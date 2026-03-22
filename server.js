import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { getConfig } from "./src/lib/config.js";
import { CoverWhaleAppClient } from "./src/lib/coverwhale-app-client.js";
import { buildBindRequest, CoverWhaleClient } from "./src/lib/coverwhale-client.js";
import { FmcsaClient, mergeCarrierProfiles } from "./src/lib/fmcsa-client.js";
import { shouldServeSpaFallback } from "./src/lib/http-helpers.js";
import { buildBindPayload, buildQuotePayload, createEmptyDraft, hydrateDraftFromCarrier } from "./src/lib/intake.js";
import { normalizeMvrNowResponse, validateMvrNowOrder } from "./src/lib/mvrnow.js";
import { MvrNowClient } from "./src/lib/mvrnow-client.js";
import { optionsPayload } from "./src/lib/options.js";
import {
  sampleBindResponse,
  sampleIndicationResponse,
  sampleMvrNowMetadata,
  sampleMvrNowResponse,
  sampleQuoteResponse,
  sampleSubmissionStatus
} from "./src/lib/sample-data.js";
import { DraftStore } from "./src/lib/storage.js";
import { validateIntakeDraft } from "./src/lib/validation.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, "public");
const config = getConfig();
const coverWhaleClient = new CoverWhaleClient(config.coverWhale);
const coverWhaleAppClient = new CoverWhaleAppClient(config.coverWhale);
const fmcsaClient = new FmcsaClient(config.fmcsa);
const mvrNowClient = new MvrNowClient(config.mvrNow);
const draftStore = new DraftStore(config.database);

await draftStore.init();

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  response.end(JSON.stringify(payload, null, 2));
}

function sendText(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store"
  });
  response.end(String(payload ?? ""));
}

async function readJsonBody(request) {
  const chunks = [];
  for await (const chunk of request) {
    chunks.push(chunk);
  }

  if (!chunks.length) {
    return {};
  }

  const raw = Buffer.concat(chunks).toString("utf8");
  try {
    return JSON.parse(raw);
  } catch {
    const error = new Error("Request body must be valid JSON.");
    error.statusCode = 400;
    throw error;
  }
}

function getMimeType(filePath) {
  switch (path.extname(filePath)) {
    case ".css":
      return "text/css; charset=utf-8";
    case ".js":
      return "text/javascript; charset=utf-8";
    case ".json":
      return "application/json; charset=utf-8";
    case ".png":
      return "image/png";
    case ".ico":
      return "image/x-icon";
    case ".svg":
      return "image/svg+xml";
    case ".webmanifest":
      return "application/manifest+json; charset=utf-8";
    case ".html":
    default:
      return "text/html; charset=utf-8";
  }
}

async function serveStaticFile(urlPath, response) {
  const safePath = urlPath === "/" ? "/index.html" : urlPath;
  const resolvedPath = path.normalize(path.join(publicDir, safePath));
  if (!resolvedPath.startsWith(publicDir)) {
    sendJson(response, 403, { error: "Forbidden." });
    return;
  }

  try {
    const content = await fs.readFile(resolvedPath);
    response.writeHead(200, {
      "Content-Type": getMimeType(resolvedPath)
    });
    response.end(content);
  } catch (error) {
    if (shouldServeSpaFallback(safePath, error)) {
      const fallback = await fs.readFile(path.join(publicDir, "index.html"));
      response.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8"
      });
      response.end(fallback);
      return;
    }

    if (error?.code === "ENOENT") {
      sendText(response, 404, "Not found.");
      return;
    }

    throw error;
  }
}

async function buildPayloadResponse(draft) {
  const errors = validateIntakeDraft(draft);
  if (errors.length) {
    const error = new Error("Validation failed.");
    error.statusCode = 422;
    error.payload = { errors };
    throw error;
  }

  return buildQuotePayload(draft, config.agency);
}

function getServicesPayload() {
  return {
    fmcsa: config.fmcsa.useSampleResponses ? "sample" : "live",
    coverWhale: config.coverWhale.useSampleResponses ? "sample" : "live",
    mvrNow: config.mvrNow.useSampleResponses ? "sample" : "live"
  };
}

function extractSubmissionStatus(response) {
  return String(response?.status || response?.submissionStatus?.status || "").trim();
}

function extractPendingStatus(response) {
  return String(response?.pending_status || response?.submissionStatus?.pending_status || "").trim();
}

function extractQuotePdf(response) {
  return String(response?.quote_pdf || response?.documents?.new_business?.quote_pdf || "").trim();
}

function buildSubmissionSnapshot(action, response, currentSubmission = {}) {
  return {
    submissionNumber: String(response?.submission_number || currentSubmission?.submissionNumber || "").trim(),
    status: extractSubmissionStatus(response) || String(currentSubmission?.status || "").trim(),
    pendingStatus: extractPendingStatus(response) || String(currentSubmission?.pendingStatus || "").trim(),
    quotePdf: extractQuotePdf(response) || String(currentSubmission?.quotePdf || "").trim(),
    lastAction: action,
    lastCheckedAt: new Date().toISOString()
  };
}

async function buildWorkspacePayload({ draft = createEmptyDraft(), draftId = "", submission = null, activities = null } = {}) {
  const [recentDrafts, recentActivity] = await Promise.all([
    draftStore.listDrafts({ limit: 8 }),
    activities != null
      ? Promise.resolve(activities)
      : draftStore.listActivity(draftId ? { draftId, limit: 8 } : { limit: 8 })
  ]);

  return {
    draft,
    draftId,
    submission,
    agency: config.agency,
    services: getServicesPayload(),
    storage: draftStore.describe(),
    recentDrafts,
    recentActivity
  };
}

async function listSidebarPayload(draftId) {
  if (!draftId) {
    return {};
  }

  const [recentDrafts, recentActivity] = await Promise.all([
    draftStore.listDrafts({ limit: 8 }),
    draftStore.listActivity({ draftId, limit: 8 })
  ]);

  return { recentDrafts, recentActivity };
}

async function getLookupBaseDraft(draftId = "") {
  if (!draftId) {
    return createEmptyDraft();
  }

  const existing = await draftStore.getDraft(draftId);
  return existing?.draft || createEmptyDraft();
}

async function recordWorkspaceActivity(entry) {
  return draftStore.recordActivity(entry);
}

function coverWhaleAppLookupEnabled() {
  return (
    !config.fmcsa.useSampleResponses &&
    !config.coverWhale.appUseSampleResponses &&
    Boolean(config.coverWhale.appBaseUrl && config.coverWhale.appUsername && config.coverWhale.appPassword)
  );
}

async function lookupCarrier(dotNumber) {
  try {
    const fmcsaLookup = await fmcsaClient.lookupCarrier(dotNumber);
    if (!coverWhaleAppLookupEnabled()) {
      return fmcsaLookup;
    }

    try {
      const appLookup = await coverWhaleAppClient.lookupCarrier(dotNumber);
      return {
        source: `${fmcsaLookup.source}+${appLookup.source}`,
        carrier: mergeCarrierProfiles(fmcsaLookup.carrier, appLookup.carrier),
        raw: {
          fmcsa: fmcsaLookup.raw,
          coverWhaleApp: appLookup.raw
        }
      };
    } catch (error) {
      return {
        ...fmcsaLookup,
        warnings: [
          {
            source: "coverwhale-app-session",
            message: error.message,
            statusCode: error.statusCode || 500
          }
        ]
      };
    }
  } catch (fmcsaError) {
    if (!coverWhaleAppLookupEnabled()) {
      throw fmcsaError;
    }

    const appLookup = await coverWhaleAppClient.lookupCarrier(dotNumber);
    return {
      source: appLookup.source,
      carrier: appLookup.carrier,
      raw: {
        fmcsaError: {
          message: fmcsaError.message,
          statusCode: fmcsaError.statusCode || 500,
          ...(fmcsaError.payload ? { payload: fmcsaError.payload } : {})
        },
        coverWhaleApp: appLookup.raw
      }
    };
  }
}

async function handleApi(request, response, url) {
  if (request.method === "GET" && url.pathname === "/api/health") {
    sendJson(response, 200, {
      ok: true,
      services: getServicesPayload(),
      storage: draftStore.describe()
    });
    return true;
  }

  if (request.method === "GET" && url.pathname === "/api/options") {
    sendJson(response, 200, optionsPayload);
    return true;
  }

  if (request.method === "GET" && url.pathname === "/api/draft") {
    sendJson(response, 200, await buildWorkspacePayload());
    return true;
  }

  if (request.method === "GET" && url.pathname === "/api/drafts") {
    const limit = Number(url.searchParams.get("limit") || 8);
    const [drafts, recentActivity] = await Promise.all([
      draftStore.listDrafts({ limit }),
      draftStore.listActivity({ limit })
    ]);
    sendJson(response, 200, { drafts, recentActivity, storage: draftStore.describe() });
    return true;
  }

  if (request.method === "GET" && url.pathname.startsWith("/api/drafts/")) {
    const draftId = decodeURIComponent(url.pathname.replace("/api/drafts/", ""));
    const record = await draftStore.getDraft(draftId);
    if (!record) {
      const error = new Error(`Draft ${draftId} was not found.`);
      error.statusCode = 404;
      throw error;
    }

    sendJson(response, 200, {
      ...record,
      ...(await buildWorkspacePayload({
        draft: record.draft,
        draftId: record.draftId,
        submission: record.submission,
        activities: record.activities
      }))
    });
    return true;
  }

  if (request.method === "POST" && url.pathname === "/api/drafts") {
    const { draft, draftId = "", submission = {} } = await readJsonBody(request);
    if (!draft) {
      const error = new Error("Draft payload is required.");
      error.statusCode = 422;
      throw error;
    }

    const saved = await draftStore.saveDraft({ draftId, draft, submission });
    await recordWorkspaceActivity({
      draftId: saved.draftId,
      service: "workspace",
      action: "save-draft",
      status: "saved",
      message: `Saved ${saved.summary.title}`
    });

    sendJson(response, 200, {
      draftId: saved.draftId,
      summary: saved.summary,
      recentDrafts: saved.recentDrafts,
      recentActivity: await draftStore.listActivity({ draftId: saved.draftId, limit: 8 }),
      storage: draftStore.describe()
    });
    return true;
  }

  if (request.method === "GET" && url.pathname === "/api/mvrnow/metadata") {
    const forceRefresh = ["1", "true", "yes"].includes(String(url.searchParams.get("refresh") || "").toLowerCase());
    const metadataResponse = config.mvrNow.useSampleResponses
      ? { metadata: sampleMvrNowMetadata }
      : await mvrNowClient.fetchMetadata({ forceRefresh });

    sendJson(response, 200, {
      mode: config.mvrNow.useSampleResponses ? "sample" : "live",
      metadata: metadataResponse.metadata
    });
    return true;
  }

  if (request.method === "GET" && url.pathname.startsWith("/api/fmcsa/")) {
    const dotNumber = decodeURIComponent(url.pathname.replace("/api/fmcsa/", ""));
    const draftId = String(url.searchParams.get("draftId") || "").trim();
    const lookup = await lookupCarrier(dotNumber);
    const hydratedDraft = hydrateDraftFromCarrier(await getLookupBaseDraft(draftId), lookup.carrier);
    let saved = null;

    if (draftId) {
      saved = await draftStore.saveDraft({ draftId, draft: hydratedDraft });
      await recordWorkspaceActivity({
        draftId,
        service: "fmcsa",
        action: "lookup",
        status: "completed",
        message: `Prefilled DOT ${dotNumber}`,
        response: lookup
      });
    }

    sendJson(response, 200, {
      lookup,
      ...(await buildWorkspacePayload({
        draft: hydratedDraft,
        draftId: saved?.draftId || draftId
      }))
    });
    return true;
  }

  if (request.method === "POST" && url.pathname === "/api/coverwhale/preview") {
    const { draft } = await readJsonBody(request);
    const payload = await buildPayloadResponse(draft);
    sendJson(response, 200, {
      mode: "local",
      payload
    });
    return true;
  }

  if (request.method === "POST" && url.pathname === "/api/coverwhale/indication") {
    const { draft, draftId = "", submission = {} } = await readJsonBody(request);
    const payload = await buildPayloadResponse(draft);
    const result = config.coverWhale.useSampleResponses
      ? sampleIndicationResponse
      : await coverWhaleClient.indication(payload);
    const submissionSnapshot = buildSubmissionSnapshot("indication", result, submission);

    if (draftId) {
      await draftStore.saveDraft({ draftId, draft, submission: submissionSnapshot });
      await recordWorkspaceActivity({
        draftId,
        service: "coverwhale",
        action: "indication",
        status: submissionSnapshot.status || "Indication",
        submissionNumber: submissionSnapshot.submissionNumber,
        message: `Indication returned ${submissionSnapshot.status || "Indication"}`,
        request: payload,
        response: result
      });
    }

    sendJson(response, 200, {
      mode: config.coverWhale.useSampleResponses ? "sample" : "live",
      request: payload,
      response: result,
      submission: submissionSnapshot,
      ...(await listSidebarPayload(draftId))
    });
    return true;
  }

  if (request.method === "POST" && url.pathname === "/api/coverwhale/quote") {
    const { draft, draftId = "", submission = {} } = await readJsonBody(request);
    const payload = await buildPayloadResponse(draft);
    const result = config.coverWhale.useSampleResponses ? sampleQuoteResponse : await coverWhaleClient.quote(payload);
    const submissionSnapshot = buildSubmissionSnapshot("quote", result, submission);

    if (draftId) {
      await draftStore.saveDraft({ draftId, draft, submission: submissionSnapshot });
      await recordWorkspaceActivity({
        draftId,
        service: "coverwhale",
        action: "quote",
        status: submissionSnapshot.status || "Quoted",
        submissionNumber: submissionSnapshot.submissionNumber,
        message: `Quote returned ${submissionSnapshot.status || "Quoted"}`,
        request: payload,
        response: result
      });
    }

    sendJson(response, 200, {
      mode: config.coverWhale.useSampleResponses ? "sample" : "live",
      request: payload,
      response: result,
      submission: submissionSnapshot,
      ...(await listSidebarPayload(draftId))
    });
    return true;
  }

  if (request.method === "GET" && url.pathname.startsWith("/api/coverwhale/submission/")) {
    const submissionNumber = decodeURIComponent(url.pathname.replace("/api/coverwhale/submission/", ""));
    const draftId = String(url.searchParams.get("draftId") || "").trim();
    const result = config.coverWhale.useSampleResponses
      ? { ...sampleSubmissionStatus, submission_number: submissionNumber || sampleSubmissionStatus.submission_number }
      : await coverWhaleClient.submissionStatus(submissionNumber);
    const submissionSnapshot = buildSubmissionSnapshot("submission-status", result, { submissionNumber });

    if (draftId) {
      const existing = await draftStore.getDraft(draftId);
      if (existing) {
        await draftStore.saveDraft({ draftId, draft: existing.draft, submission: submissionSnapshot });
      }
      await recordWorkspaceActivity({
        draftId,
        service: "coverwhale",
        action: "submission-status",
        status: submissionSnapshot.status || "Submitted",
        submissionNumber: submissionSnapshot.submissionNumber,
        message: `Submission status refreshed to ${submissionSnapshot.status || "Submitted"}`,
        response: result
      });
    }

    sendJson(response, 200, {
      mode: config.coverWhale.useSampleResponses ? "sample" : "live",
      response: result,
      submission: submissionSnapshot,
      ...(await listSidebarPayload(draftId))
    });
    return true;
  }

  if ((request.method === "POST" || request.method === "PUT") && url.pathname.startsWith("/api/coverwhale/bind/")) {
    const submissionNumber = decodeURIComponent(url.pathname.replace("/api/coverwhale/bind/", ""));
    const { draft, draftId = "", submission = {} } = await readJsonBody(request);
    const bindPayload = buildBindPayload(draft, config.agency);
    const bindRequest = buildBindRequest(config.coverWhale.bindPathTemplate, submissionNumber, bindPayload);
    const result = config.coverWhale.useSampleResponses
      ? { ...sampleBindResponse, submission_number: submissionNumber || sampleBindResponse.submission_number }
      : await coverWhaleClient.bind(submissionNumber, bindPayload);
    const submissionSnapshot = buildSubmissionSnapshot("bind", result, submission);

    if (draftId) {
      await draftStore.saveDraft({ draftId, draft, submission: submissionSnapshot });
      await recordWorkspaceActivity({
        draftId,
        service: "coverwhale",
        action: "bind",
        status: submissionSnapshot.status || "Bound",
        submissionNumber: submissionSnapshot.submissionNumber,
        message: `Bind returned ${submissionSnapshot.status || "Bound"}`,
        request: bindRequest.body,
        response: result
      });
    }

    sendJson(response, 200, {
      mode: config.coverWhale.useSampleResponses ? "sample" : "live",
      request: {
        method: config.coverWhale.bindMethod,
        path: bindRequest.path,
        body: bindRequest.body
      },
      response: result,
      submission: submissionSnapshot,
      ...(await listSidebarPayload(draftId))
    });
    return true;
  }

  if (request.method === "POST" && url.pathname === "/api/mvrnow/order") {
    const { draft, draftId = "", driverIndex = 0 } = await readJsonBody(request);
    const driver = draft?.drivers?.[Number(driverIndex)];
    if (!driver) {
      const error = new Error("Choose a driver before ordering an MVR.");
      error.statusCode = 422;
      throw error;
    }

    const metadataResponse = config.mvrNow.useSampleResponses
      ? { metadata: sampleMvrNowMetadata }
      : await mvrNowClient.fetchMetadata();

    const errors = validateMvrNowOrder(driver, metadataResponse.metadata);
    if (errors.length) {
      const error = new Error("Validation failed.");
      error.statusCode = 422;
      error.payload = { errors };
      throw error;
    }

    const result = config.mvrNow.useSampleResponses
      ? {
          request: {
            driverIndex: Number(driverIndex)
          },
          response: sampleMvrNowResponse,
          normalized: normalizeMvrNowResponse(sampleMvrNowResponse)
        }
      : await mvrNowClient.orderDriver(driver, metadataResponse.metadata, {
          driverIndex: Number(driverIndex)
        });

    if (draftId) {
      await recordWorkspaceActivity({
        draftId,
        service: "mvrnow",
        action: "order",
        status: result.normalized?.status || result.response?.status || "ordered",
        message: `Ordered MVR for ${driver.firstName || ""} ${driver.lastName || ""}`.trim(),
        response: result.response
      });
    }

    sendJson(response, 200, {
      mode: config.mvrNow.useSampleResponses ? "sample" : "live",
      request: result.request,
      metadata: metadataResponse.metadata,
      response: result.response,
      normalized: result.normalized,
      ...(await listSidebarPayload(draftId))
    });
    return true;
  }

  return false;
}

const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://${request.headers.host}`);
    const handled = await handleApi(request, response, url);
    if (handled) {
      return;
    }

    await serveStaticFile(url.pathname, response);
  } catch (error) {
    const statusCode = error.statusCode || 500;
    sendJson(response, statusCode, {
      error: error.message || "Unexpected server error.",
      ...(error.payload || {})
    });
  }
});

server.listen(config.port, () => {
  console.log(`GreenLite Risk Desk running on http://localhost:${config.port}`);
});
