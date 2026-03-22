import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import test from "node:test";

import { createEmptyDraft } from "../src/lib/intake.js";
import { DraftStore } from "../src/lib/storage.js";

async function createFileBackedStore(name) {
  const directory = path.join(process.cwd(), "tmp", "test-storage");
  await fs.mkdir(directory, { recursive: true });
  const filePath = path.join(directory, `${name}-${Date.now()}-${Math.random().toString(16).slice(2)}.json`);
  const store = new DraftStore({ filePath });
  await store.init();
  return { store, filePath };
}

test("DraftStore file mode saves and reloads draft records", async () => {
  const { store, filePath } = await createFileBackedStore("draft-save");
  const draft = createEmptyDraft();
  draft.lookup.dotNumber = "1981247";
  draft.business.legalName = "J M T EXPRESS TRANSPORT LLC";

  const saved = await store.saveDraft({
    draft,
    submission: {
      submissionNumber: "266045735967",
      status: "Indication",
      lastAction: "indication"
    }
  });

  const reloaded = await store.getDraft(saved.draftId);
  const recentDrafts = await store.listDrafts();

  assert.ok(saved.draftId);
  assert.equal(saved.summary.title, "J M T EXPRESS TRANSPORT LLC");
  assert.equal(reloaded.summary.submissionNumber, "266045735967");
  assert.equal(reloaded.submission.status, "Indication");
  assert.equal(reloaded.draft.lookup.dotNumber, "1981247");
  assert.equal(recentDrafts[0].id, saved.draftId);

  await store.close();
  await fs.unlink(filePath);
});

test("DraftStore file mode records activity per saved draft", async () => {
  const { store, filePath } = await createFileBackedStore("draft-activity");
  const draft = createEmptyDraft();
  draft.business.legalName = "Sample Carrier";

  const saved = await store.saveDraft({ draft });
  await store.recordActivity({
    draftId: saved.draftId,
    service: "coverwhale",
    action: "quote",
    status: "Quoted",
    submissionNumber: "260260449552",
    message: "Quote returned Quoted"
  });

  const draftActivities = await store.listActivity({ draftId: saved.draftId, limit: 5 });
  const allActivities = await store.listActivity({ limit: 5 });

  assert.equal(draftActivities.length, 1);
  assert.equal(draftActivities[0].action, "quote");
  assert.equal(draftActivities[0].submissionNumber, "260260449552");
  assert.equal(allActivities[0].draftId, saved.draftId);

  await store.close();
  await fs.unlink(filePath);
});

test("DraftStore redacts sensitive activity payload fields before persisting", async () => {
  const { store, filePath } = await createFileBackedStore("draft-redaction");
  const saved = await store.saveDraft({ draft: createEmptyDraft() });

  await store.recordActivity({
    draftId: saved.draftId,
    service: "coverwhale",
    action: "quote",
    request: {
      password: "secret",
      drivers: [{ licenseNumber: "2357659", dateOfBirth: "1966-03-27" }]
    },
    response: {
      AccessToken: "abc123",
      apiKey: "top-secret",
      ok: true
    }
  });

  const raw = JSON.parse(await fs.readFile(filePath, "utf8"));
  const activity = raw.activities[0];

  assert.equal(activity.request.password, "[redacted]");
  assert.equal(activity.request.drivers[0].licenseNumber, "[redacted]");
  assert.equal(activity.request.drivers[0].dateOfBirth, "[redacted]");
  assert.equal(activity.response.AccessToken, "[redacted]");
  assert.equal(activity.response.apiKey, "[redacted]");
  assert.equal(activity.response.ok, true);

  await store.close();
  await fs.unlink(filePath);
});
