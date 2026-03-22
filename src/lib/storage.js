import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

import pg from "pg";

const { Pool } = pg;

const DEFAULT_STATE = {
  drafts: [],
  activities: []
};

const SENSITIVE_ACTIVITY_KEY_PATTERN =
  /(?:password|passcode|access[_-]?token|token|authorization|api[_-]?key|license(?:Number)?|driver[_-]?license[_-]?number|ssn|socialsecurity|dateOfBirth|date_of_birth)/i;

function clone(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

function redactActivityValue(value, key = "") {
  if (value == null) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => redactActivityValue(item));
  }

  if (typeof value !== "object") {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value).map(([entryKey, entryValue]) => {
      if (SENSITIVE_ACTIVITY_KEY_PATTERN.test(entryKey) || SENSITIVE_ACTIVITY_KEY_PATTERN.test(key)) {
        return [entryKey, "[redacted]"];
      }

      return [entryKey, redactActivityValue(entryValue, entryKey)];
    })
  );
}

function normalizeLimit(value, fallback = 8, max = 50) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return fallback;
  }

  return Math.min(Math.max(Math.trunc(numeric), 1), max);
}

function toIsoString(value, fallback = new Date().toISOString()) {
  if (!value) {
    return fallback;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : date.toISOString();
}

function sortByUpdatedAt(items) {
  return [...items].sort((left, right) => {
    return new Date(right.updatedAt || right.createdAt || 0).getTime() - new Date(left.updatedAt || left.createdAt || 0).getTime();
  });
}

function sortByCreatedAt(items) {
  return [...items].sort((left, right) => {
    return new Date(right.createdAt || 0).getTime() - new Date(left.createdAt || 0).getTime();
  });
}

function draftTitleFromData(draft, draftId) {
  const legalName = String(draft?.business?.legalName || "").trim();
  if (legalName) {
    return legalName;
  }

  const dbaName = String(draft?.business?.dbaName || "").trim();
  if (dbaName) {
    return dbaName;
  }

  const dotNumber = String(draft?.lookup?.dotNumber || "").trim();
  if (dotNumber) {
    return `DOT ${dotNumber}`;
  }

  return `Draft ${String(draftId || "").slice(0, 8) || "workspace"}`;
}

function summarizeDraftRecord(record) {
  const createdAt = toIsoString(record.createdAt);
  const updatedAt = toIsoString(record.updatedAt, createdAt);
  const submission = clone(record.submission) || {};
  const dotNumber = String(record.dotNumber || record.draft?.lookup?.dotNumber || "").trim();
  const insuredName = String(record.insuredName || record.draft?.business?.legalName || record.draft?.business?.dbaName || "").trim();
  const submissionStatus = String(submission.status || record.submissionStatus || "").trim() || "Draft";
  const lastAction = String(submission.lastAction || record.lastAction || "").trim() || "draft";

  return {
    id: record.id,
    title: String(record.title || draftTitleFromData(record.draft, record.id)).trim(),
    dotNumber,
    insuredName,
    submissionNumber: String(submission.submissionNumber || record.submissionNumber || "").trim(),
    submissionStatus,
    pendingStatus: String(submission.pendingStatus || record.pendingStatus || "").trim(),
    quotePdf: String(submission.quotePdf || record.quotePdf || "").trim(),
    lastAction,
    createdAt,
    updatedAt
  };
}

function summarizeActivityRecord(record) {
  return {
    id: record.id,
    draftId: record.draftId || "",
    service: record.service || "workspace",
    action: record.action || "unknown",
    status: record.status || "",
    submissionNumber: record.submissionNumber || "",
    message: record.message || "",
    error: record.error || "",
    createdAt: toIsoString(record.createdAt)
  };
}

function normalizeSubmission(submission = {}) {
  return {
    submissionNumber: String(submission.submissionNumber || "").trim(),
    status: String(submission.status || "").trim(),
    pendingStatus: String(submission.pendingStatus || "").trim(),
    quotePdf: String(submission.quotePdf || "").trim(),
    lastAction: String(submission.lastAction || "").trim(),
    lastCheckedAt: submission.lastCheckedAt ? toIsoString(submission.lastCheckedAt) : ""
  };
}

function buildDraftRecord({ draftId, draft, submission, createdAt, updatedAt }) {
  const id = draftId || crypto.randomUUID();
  const normalizedDraft = clone(draft);
  const normalizedSubmission = normalizeSubmission(submission);
  const title = draftTitleFromData(normalizedDraft, id);
  const dotNumber = String(normalizedDraft?.lookup?.dotNumber || "").trim();
  const insuredName = String(normalizedDraft?.business?.legalName || normalizedDraft?.business?.dbaName || "").trim();

  return {
    id,
    title,
    dotNumber,
    insuredName,
    lastAction: normalizedSubmission.lastAction || "draft",
    submissionNumber: normalizedSubmission.submissionNumber,
    submissionStatus: normalizedSubmission.status || "Draft",
    pendingStatus: normalizedSubmission.pendingStatus,
    quotePdf: normalizedSubmission.quotePdf,
    draft: normalizedDraft,
    submission: normalizedSubmission,
    createdAt: toIsoString(createdAt),
    updatedAt: toIsoString(updatedAt)
  };
}

function buildActivityRecord(entry) {
  return {
    id: entry.id || crypto.randomUUID(),
    draftId: entry.draftId || "",
    service: entry.service || "workspace",
    action: entry.action || "unknown",
    status: entry.status || "",
    submissionNumber: entry.submissionNumber || "",
    message: entry.message || "",
    error: entry.error || "",
    request: redactActivityValue(clone(entry.request)) ?? null,
    response: redactActivityValue(clone(entry.response)) ?? null,
    createdAt: toIsoString(entry.createdAt)
  };
}

export class DraftStore {
  constructor(config = {}) {
    this.mode = config.url ? "postgres" : "file";
    this.filePath = config.filePath || path.join(process.cwd(), "tmp", "greenlite-cw-api-1-storage.json");
    this.pool =
      this.mode === "postgres"
        ? new Pool({
            connectionString: config.url,
            max: Number(config.maxConnections || 10),
            idleTimeoutMillis: 10_000,
            connectionTimeoutMillis: 3_000,
            ssl: config.ssl ? { rejectUnauthorized: false } : false
          })
        : null;
    this.readyPromise = null;
    this.fileWriteQueue = Promise.resolve();
  }

  describe() {
    return {
      mode: this.mode,
      label: this.mode === "postgres" ? "PostgreSQL" : "Local file"
    };
  }

  async init() {
    if (!this.readyPromise) {
      this.readyPromise = this.mode === "postgres" ? this.#initPostgres() : this.#initFile();
    }

    return this.readyPromise;
  }

  async listDrafts({ limit = 8 } = {}) {
    await this.init();
    const safeLimit = normalizeLimit(limit);

    if (this.mode === "postgres") {
      const result = await this.pool.query(
        `
          select
            id,
            title,
            dot_number as "dotNumber",
            insured_name as "insuredName",
            last_action as "lastAction",
            submission_number as "submissionNumber",
            submission_status as "submissionStatus",
            pending_status as "pendingStatus",
            quote_pdf as "quotePdf",
            draft,
            submission,
            created_at as "createdAt",
            updated_at as "updatedAt"
          from intake_drafts
          order by updated_at desc
          limit $1
        `,
        [safeLimit]
      );

      return result.rows.map(summarizeDraftRecord);
    }

    const state = await this.#readFileState();
    return sortByUpdatedAt(state.drafts).slice(0, safeLimit).map(summarizeDraftRecord);
  }

  async getDraft(draftId) {
    await this.init();
    if (!draftId) {
      return null;
    }

    if (this.mode === "postgres") {
      const result = await this.pool.query(
        `
          select
            id,
            title,
            dot_number as "dotNumber",
            insured_name as "insuredName",
            last_action as "lastAction",
            submission_number as "submissionNumber",
            submission_status as "submissionStatus",
            pending_status as "pendingStatus",
            quote_pdf as "quotePdf",
            draft,
            submission,
            created_at as "createdAt",
            updated_at as "updatedAt"
          from intake_drafts
          where id = $1
          limit 1
        `,
        [draftId]
      );

      const row = result.rows[0];
      if (!row) {
        return null;
      }

      return {
        draftId: row.id,
        draft: clone(row.draft),
        submission: normalizeSubmission(row.submission),
        summary: summarizeDraftRecord(row),
        activities: await this.listActivity({ draftId: row.id, limit: 20 })
      };
    }

    const state = await this.#readFileState();
    const record = state.drafts.find((draft) => draft.id === draftId);
    if (!record) {
      return null;
    }

    return {
      draftId: record.id,
      draft: clone(record.draft),
      submission: normalizeSubmission(record.submission),
      summary: summarizeDraftRecord(record),
      activities: await this.listActivity({ draftId: record.id, limit: 20 })
    };
  }

  async saveDraft({ draftId, draft, submission = {} }) {
    await this.init();
    const now = new Date().toISOString();

    if (this.mode === "postgres") {
      const existing = draftId
        ? await this.pool.query(`select created_at as "createdAt" from intake_drafts where id = $1 limit 1`, [draftId])
        : { rows: [] };
      const record = buildDraftRecord({
        draftId,
        draft,
        submission,
        createdAt: existing.rows[0]?.createdAt || now,
        updatedAt: now
      });

      await this.pool.query(
        `
          insert into intake_drafts (
            id,
            title,
            dot_number,
            insured_name,
            last_action,
            submission_number,
            submission_status,
            pending_status,
            quote_pdf,
            draft,
            submission,
            created_at,
            updated_at
          )
          values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11::jsonb, $12::timestamptz, $13::timestamptz)
          on conflict (id) do update set
            title = excluded.title,
            dot_number = excluded.dot_number,
            insured_name = excluded.insured_name,
            last_action = excluded.last_action,
            submission_number = excluded.submission_number,
            submission_status = excluded.submission_status,
            pending_status = excluded.pending_status,
            quote_pdf = excluded.quote_pdf,
            draft = excluded.draft,
            submission = excluded.submission,
            updated_at = excluded.updated_at
        `,
        [
          record.id,
          record.title,
          record.dotNumber,
          record.insuredName,
          record.lastAction,
          record.submissionNumber,
          record.submissionStatus,
          record.pendingStatus,
          record.quotePdf,
          JSON.stringify(record.draft),
          JSON.stringify(record.submission),
          record.createdAt,
          record.updatedAt
        ]
      );

      return {
        draftId: record.id,
        summary: summarizeDraftRecord(record),
        recentDrafts: await this.listDrafts()
      };
    }

    const saved = await this.#withFileState(async (state) => {
      const existingIndex = state.drafts.findIndex((record) => record.id === draftId);
      const createdAt = existingIndex >= 0 ? state.drafts[existingIndex].createdAt : now;
      const record = buildDraftRecord({
        draftId,
        draft,
        submission,
        createdAt,
        updatedAt: now
      });

      if (existingIndex >= 0) {
        state.drafts[existingIndex] = record;
      } else {
        state.drafts.push(record);
      }

      return record;
    });

    return {
      draftId: saved.id,
      summary: summarizeDraftRecord(saved),
      recentDrafts: await this.listDrafts()
    };
  }

  async recordActivity(entry) {
    await this.init();
    const activity = buildActivityRecord(entry);

    if (this.mode === "postgres") {
      await this.pool.query(
        `
          insert into intake_activity (
            id,
            draft_id,
            service,
            action,
            status,
            submission_number,
            message,
            error,
            request,
            response,
            created_at
          )
          values ($1, nullif($2, ''), $3, $4, $5, $6, $7, $8, $9::jsonb, $10::jsonb, $11::timestamptz)
        `,
        [
          activity.id,
          activity.draftId,
          activity.service,
          activity.action,
          activity.status,
          activity.submissionNumber,
          activity.message,
          activity.error,
          JSON.stringify(activity.request),
          JSON.stringify(activity.response),
          activity.createdAt
        ]
      );

      return summarizeActivityRecord(activity);
    }

    const stored = await this.#withFileState(async (state) => {
      state.activities.push(activity);
      return activity;
    });

    return summarizeActivityRecord(stored);
  }

  async listActivity({ draftId = "", limit = 8 } = {}) {
    await this.init();
    const safeLimit = normalizeLimit(limit);

    if (this.mode === "postgres") {
      const values = draftId ? [draftId, safeLimit] : [safeLimit];
      const result = draftId
        ? await this.pool.query(
            `
              select
                id,
                coalesce(draft_id, '') as "draftId",
                service,
                action,
                status,
                submission_number as "submissionNumber",
                message,
                error,
                created_at as "createdAt"
              from intake_activity
              where draft_id = $1
              order by created_at desc
              limit $2
            `,
            values
          )
        : await this.pool.query(
            `
              select
                id,
                coalesce(draft_id, '') as "draftId",
                service,
                action,
                status,
                submission_number as "submissionNumber",
                message,
                error,
                created_at as "createdAt"
              from intake_activity
              order by created_at desc
              limit $1
            `,
            values
          );

      return result.rows.map(summarizeActivityRecord);
    }

    const state = await this.#readFileState();
    const filtered = draftId ? state.activities.filter((entry) => entry.draftId === draftId) : state.activities;
    return sortByCreatedAt(filtered).slice(0, safeLimit).map(summarizeActivityRecord);
  }

  async close() {
    if (this.pool) {
      await this.pool.end();
    }
  }

  async #initPostgres() {
    await this.pool.query(`
      create table if not exists intake_drafts (
        id text primary key,
        title text not null,
        dot_number text,
        insured_name text,
        last_action text not null default 'draft',
        submission_number text,
        submission_status text,
        pending_status text,
        quote_pdf text,
        draft jsonb not null,
        submission jsonb not null,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )
    `);

    await this.pool.query(`
      create index if not exists intake_drafts_updated_at_idx
      on intake_drafts (updated_at desc)
    `);

    await this.pool.query(`
      create table if not exists intake_activity (
        id text primary key,
        draft_id text references intake_drafts(id) on delete set null,
        service text not null,
        action text not null,
        status text,
        submission_number text,
        message text,
        error text,
        request jsonb,
        response jsonb,
        created_at timestamptz not null default now()
      )
    `);

    await this.pool.query(`
      create index if not exists intake_activity_created_at_idx
      on intake_activity (created_at desc)
    `);

    await this.pool.query(`
      create index if not exists intake_activity_draft_id_created_at_idx
      on intake_activity (draft_id, created_at desc)
    `);
  }

  async #initFile() {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });

    try {
      await fs.access(this.filePath);
    } catch {
      await fs.writeFile(this.filePath, JSON.stringify(DEFAULT_STATE, null, 2), "utf8");
    }
  }

  async #readFileState() {
    const raw = await fs.readFile(this.filePath, "utf8");
    try {
      const parsed = JSON.parse(raw);
      return {
        drafts: Array.isArray(parsed?.drafts) ? parsed.drafts : [],
        activities: Array.isArray(parsed?.activities) ? parsed.activities : []
      };
    } catch {
      return clone(DEFAULT_STATE);
    }
  }

  async #withFileState(mutator) {
    const run = async () => {
      const state = await this.#readFileState();
      const result = await mutator(state);
      await fs.writeFile(this.filePath, JSON.stringify(state, null, 2), "utf8");
      return result;
    };

    this.fileWriteQueue = this.fileWriteQueue.then(run, run);
    return this.fileWriteQueue;
  }
}
