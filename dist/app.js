const itemFactories = {
  vehicles: () => ({
    vin: "",
    year: "",
    make: "",
    model: "",
    value: "",
    classKey: "8",
    bodyTypeKey: "tractor",
    includeAPDTowing: "N",
    ownershipType: "Owned",
    leasedToOwnerOperator: "N",
    radiusKey: "500+",
    garagedAtAddress: "Y",
    deductible: "1000",
    deductibleCollision: "1000",
    deductibleType: "",
    customDeductible: "",
    lossPayee: ""
  }),
  trailers: () => ({
    vin: "",
    year: "",
    make: "",
    model: "",
    value: "",
    bodyTypeKey: "utility_trailer",
    deductibleType: "",
    customDeductible: "",
    lossPayee: ""
  }),
  drivers: () => ({
    firstName: "",
    lastName: "",
    gender: "",
    licenseState: "",
    licenseNumber: "",
    dateOfBirth: "",
    dateOfHire: "",
    yearsExperience: "",
    monthsExperience: "0",
    eligibility: "Covered",
    accidents_total: "0",
    violations_total: "0",
    suspensions_total: "0",
    major_violations_total: "0",
    mvrNow: {
      stateOptionId: "",
      dppaCode: "6",
      releaseFormOnFile: false,
      requestorCode: "",
      reference: "",
      ssn: "",
      recordType: ""
    }
  }),
  commodities: () => ({
    commodityKey: "general_merchandise",
    commodityPercentage: "100"
  }),
  terminals: () => ({
    terminalStreet: "",
    terminalCity: "",
    terminalState: "",
    terminalZip: "",
    terminalCounty: ""
  }),
  losses: () => ({
    lossConfirmed: "Y",
    lossAlCount: "0",
    lossAlPaid: "0",
    lossApdCount: "0",
    lossApdPaid: "0",
    lossMtcCount: "0",
    lossMtcPaid: "0",
    lossTglCount: "0",
    lossTglPaid: "0",
    lossNtlCount: "0",
    lossNtlPaid: "0"
  }),
  additionalInsureds: () => ({
    Name: "",
    Street: "",
    City: "",
    State: "",
    Zip: ""
  })
};

const POLL_INTERVAL_MS = 15000;
let submissionPollTimer = null;

function createSubmissionState(overrides = {}) {
  return {
    submissionNumber: "",
    status: "",
    pendingStatus: "",
    quotePdf: "",
    lastAction: "",
    lastCheckedAt: "",
    latestResponse: null,
    bindResponse: null,
    statusResponse: null,
    polling: false,
    checkingStatus: false,
    error: "",
    ...overrides
  };
}

function createMvrNowState(overrides = {}) {
  return {
    metadata: null,
    loadingMetadata: false,
    metadataError: "",
    results: {},
    orderingDriverIndex: null,
    ...overrides
  };
}

function createPersistenceState(overrides = {}) {
  return {
    storage: null,
    draftId: "",
    saving: false,
    loadingDraftId: "",
    saveMessage: "",
    recentDrafts: [],
    recentActivity: [],
    ...overrides
  };
}

const state = {
  draft: null,
  services: null,
  options: null,
  mvrNow: createMvrNowState(),
  persistence: createPersistenceState(),
  appShell: {
    installPrompt: null,
    installed: false
  },
  preview: null,
  lastResponse: null,
  submission: createSubmissionState(),
  errors: [],
  busyAction: "",
  lookupStatus: "",
  previewDirty: true
};

const sectionCatalog = [
  { id: "section-lookup", step: "01", title: "FMCSA Prefill", detail: "Carrier lookup and enrichment" },
  { id: "section-business", step: "02", title: "Business", detail: "Insured and contact details" },
  { id: "section-addresses", step: "03", title: "Addresses", detail: "Garage, mailing, shipping" },
  { id: "section-coverage", step: "04", title: "Coverage", detail: "Limits and requested lines" },
  { id: "section-operations", step: "05", title: "Operations", detail: "Operating profile and radius" },
  { id: "section-vehicles", step: "06", title: "Vehicles", detail: "Power units and APD details" },
  { id: "section-trailers", step: "07", title: "Trailers", detail: "Trailer schedule when needed" },
  { id: "section-drivers", step: "08", title: "Drivers + MVR", detail: "Driver roster and MVRNow" },
  { id: "section-commodities", step: "09", title: "Cargo + Terminals", detail: "Commodity mix and locations" },
  { id: "section-losses", step: "10", title: "Loss History", detail: "Three years of losses" },
  { id: "section-submit", step: "11", title: "Review + Submit", detail: "Payload, indication, quote" }
];

const app = document.getElementById("app");

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatDateTime(value) {
  if (!value) {
    return "Not checked yet";
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
}

function formatSavedAt(value) {
  if (!value) {
    return "";
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit"
      });
}

function getSubmissionSnapshot() {
  return {
    submissionNumber: state.submission.submissionNumber,
    status: state.submission.status,
    pendingStatus: state.submission.pendingStatus,
    quotePdf: state.submission.quotePdf,
    lastAction: state.submission.lastAction,
    lastCheckedAt: state.submission.lastCheckedAt
  };
}

function applyWorkspacePayload(payload, { preserveOptions = true, notice = "" } = {}) {
  stopSubmissionPolling({ shouldRender: false });
  state.draft = payload.draft;
  state.services = payload.services;
  if (!preserveOptions && payload.options) {
    state.options = payload.options;
  }
  state.persistence = createPersistenceState({
    ...state.persistence,
    storage: payload.storage || state.persistence.storage,
    draftId: payload.draftId || "",
    recentDrafts: payload.recentDrafts || [],
    recentActivity: payload.recentActivity || [],
    saveMessage: notice || ""
  });
  state.submission = createSubmissionState(payload.submission || {});
  state.mvrNow.results = {};
  state.preview = null;
  state.lastResponse = null;
  state.errors = [];
  state.lookupStatus = notice || "";
  state.previewDirty = true;
  syncDraftMvrNowSelections();
}

function syncPersistenceCollections(payload) {
  if (payload.storage) {
    state.persistence.storage = payload.storage;
  }
  if (payload.recentDrafts) {
    state.persistence.recentDrafts = payload.recentDrafts;
  }
  if (payload.recentActivity) {
    state.persistence.recentActivity = payload.recentActivity;
  }
  if (payload.draftId != null) {
    state.persistence.draftId = payload.draftId;
  }
}

function getMvrNowStateOptions() {
  return state.mvrNow.metadata?.stateOptions || [];
}

function getMvrNowStateMatches(licenseState) {
  const normalizedState = String(licenseState || "").trim().toUpperCase();
  if (!normalizedState) {
    return [];
  }

  return getMvrNowStateOptions().filter((option) => option.stateCode === normalizedState);
}

function findMvrNowStateOption(driver) {
  const selectedId = String(driver?.mvrNow?.stateOptionId || "").trim();
  if (selectedId) {
    return getMvrNowStateOptions().find((option) => option.id === selectedId) || null;
  }

  const matches = getMvrNowStateMatches(driver?.licenseState);
  return matches.length === 1 ? matches[0] : null;
}

function syncDriverMvrNowSelection(driver) {
  if (!driver?.mvrNow) {
    return driver;
  }

  const selectedId = String(driver.mvrNow.stateOptionId || "").trim();
  const selectedOption = selectedId ? getMvrNowStateOptions().find((option) => option.id === selectedId) || null : null;
  const normalizedState = String(driver.licenseState || "").trim().toUpperCase();

  if (selectedOption && (!normalizedState || selectedOption.stateCode === normalizedState)) {
    return driver;
  }

  const matches = getMvrNowStateMatches(normalizedState);
  const nextStateOptionId = matches.length === 1 ? matches[0].id : "";
  if (nextStateOptionId === selectedId) {
    return driver;
  }

  return {
    ...driver,
    mvrNow: {
      ...driver.mvrNow,
      stateOptionId: nextStateOptionId
    }
  };
}

function syncDraftMvrNowSelections() {
  if (!state.draft?.drivers?.length) {
    return;
  }

  state.draft.drivers = state.draft.drivers.map(syncDriverMvrNowSelection);
}

function formatMvrNowMoney(value) {
  return value ? `$${value}` : "";
}

function formatMvrNowStateName(option) {
  const subtype = option?.subType ? ` ${option.subType}` : "";
  return `${option?.label || option?.stateCode || "Unknown"}${subtype}`.trim();
}

function formatMvrNowStateLabel(option) {
  const serviceCharge = option?.serviceCharge || option?.stateFees;
  const fee = serviceCharge ? ` (service ${formatMvrNowMoney(serviceCharge)})` : "";
  return `${formatMvrNowStateName(option)}${fee}`.trim();
}

function describeMvrNowPricing(option) {
  if (!option) {
    return "";
  }

  const details = [];
  if (option.serviceCharge || option.stateFees) {
    details.push(`Service charge ${formatMvrNowMoney(option.serviceCharge || option.stateFees)}`);
  }
  if (option.stateFee && option.stateFee !== option.serviceCharge && option.stateFee !== option.stateFees) {
    details.push(`MVRNow fee schedule ${formatMvrNowMoney(option.stateFee)}`);
  }

  return details.join(". ");
}

function formatMvrNowMetadataError(message) {
  if (/temporarily locked the login|too many login attempts/i.test(String(message || ""))) {
    return `${message} The rest of the intake can keep moving while MVRNow cools down.`;
  }

  return String(message || "");
}

function buildMvrNowMetadataSummary() {
  const metadata = state.mvrNow.metadata;
  if (!metadata) {
    return "";
  }

  const agencyName = metadata.agency?.agencyName || "MVRNow";
  const accountNumber = metadata.agency?.accountNumber || metadata.agency?.userCode || "";
  const stateOptionCount = Array.isArray(metadata.stateOptions) ? metadata.stateOptions.length : 0;
  const defaultDppaCode = metadata.defaultDppaCode || "n/a";
  const parts = [
    `${agencyName}${accountNumber ? ` account ${accountNumber}` : ""}`,
    `${stateOptionCount} state/report options loaded`,
    `default DPPA ${defaultDppaCode}`
  ];

  return parts.join(" • ");
}

function clearMvrNowResult(driverIndex) {
  if (!Number.isInteger(driverIndex)) {
    return;
  }

  delete state.mvrNow.results[driverIndex];
}

function shouldClearMvrNowResult(path) {
  return Boolean(
    path &&
      /^drivers\.\d+\.(firstName|lastName|gender|licenseState|licenseNumber|dateOfBirth|mvrNow\.)/.test(path)
  );
}

function buildMvrNowResultSummary(mvrResult) {
  if (!mvrResult) {
    return "";
  }

  const details = [];
  if (mvrResult.licenseStatus) {
    details.push(`License status: ${mvrResult.licenseStatus}`);
  }
  if (mvrResult.licenseClass) {
    details.push(`Class: ${mvrResult.licenseClass}`);
  }

  const counts = [];
  if (mvrResult.counts?.accidents_total != null) {
    counts.push(`accidents ${mvrResult.counts.accidents_total}`);
  }
  if (mvrResult.counts?.violations_total != null) {
    counts.push(`violations ${mvrResult.counts.violations_total}`);
  }
  if (mvrResult.counts?.suspensions_total != null) {
    counts.push(`suspensions ${mvrResult.counts.suspensions_total}`);
  }
  if (mvrResult.counts?.major_violations_total != null) {
    counts.push(`major violations ${mvrResult.counts.major_violations_total}`);
  }
  if (counts.length) {
    details.push(`Counts: ${counts.join(", ")}`);
  }

  if (mvrResult.pending || mvrResult.processing) {
    details.push("MVRNow is still processing this report.");
  }

  return details.join(". ");
}

function getMvrNowRequirementsForDriver(driver) {
  const stateOption = findMvrNowStateOption(driver);
  const stateCode = String(stateOption?.stateCode || driver?.licenseState || "").trim().toUpperCase();
  const requirementMap = state.options?.mvrNowStateRequirements || {};
  const specificRequirement = requirementMap[stateCode];
  const defaultRequirement = requirementMap.default || { note: "", forms: [], requestorCodeRequired: false };
  const note = [defaultRequirement.note, specificRequirement?.note].filter(Boolean).join(" ").trim();
  const forms = [];
  const seen = new Set();

  for (const form of [...(defaultRequirement.forms || []), ...(specificRequirement?.forms || [])]) {
    const key = `${form.label}|${form.href}`;
    if (!seen.has(key)) {
      seen.add(key);
      forms.push(form);
    }
  }

  return {
    stateOption,
    stateCode,
    note,
    requestorCodeRequired: Boolean(specificRequirement?.requestorCodeRequired),
    forms
  };
}

function renderMvrNowForms(forms) {
  if (!forms.length) {
    return "";
  }

  return `
    <div class="link-row">
      ${forms
        .map(
          (form) =>
            `<a class="text-link" href="${escapeHtml(form.href)}" target="_blank" rel="noreferrer noopener">${escapeHtml(
              form.label
            )}</a>`
        )
        .join(" ")}
    </div>
  `;
}

function applyMvrNowCountsToDriver(driver, counts = {}) {
  const nextDriver = { ...driver };
  for (const key of ["accidents_total", "violations_total", "suspensions_total", "major_violations_total"]) {
    if (counts[key] != null && counts[key] !== "") {
      nextDriver[key] = String(counts[key]);
    }
  }

  return nextDriver;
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

function isQuotedStatus(status, quotePdf = "") {
  const normalizedStatus = String(status || "").trim();
  return /^quoted$/i.test(normalizedStatus) || (/^submitted$/i.test(normalizedStatus) && Boolean(quotePdf));
}

function isBindInFlightStatus(status, pendingStatus = "") {
  return /bind requested|pending signatures|bound/i.test(`${status || ""} ${pendingStatus || ""}`.trim());
}

function resetSubmissionState() {
  state.submission = createSubmissionState();
}

function clearSubmissionPollingTimer() {
  if (submissionPollTimer) {
    window.clearTimeout(submissionPollTimer);
    submissionPollTimer = null;
  }
}

function stopSubmissionPolling({ shouldRender = true } = {}) {
  clearSubmissionPollingTimer();
  state.submission.polling = false;
  if (shouldRender) {
    render();
  }
}

function syncSubmissionFromResponse(action, response) {
  const submissionNumber = response?.submission_number
    ? String(response.submission_number)
    : state.submission.submissionNumber;

  if (!submissionNumber) {
    return;
  }

  if (submissionNumber !== state.submission.submissionNumber) {
    stopSubmissionPolling({ shouldRender: false });
    state.submission = createSubmissionState({ submissionNumber });
  }

  state.submission.submissionNumber = submissionNumber;
  state.submission.status = extractSubmissionStatus(response) || state.submission.status;
  state.submission.pendingStatus = extractPendingStatus(response) || state.submission.pendingStatus;
  state.submission.quotePdf = extractQuotePdf(response) || state.submission.quotePdf;
  state.submission.lastAction = action;
  state.submission.latestResponse = response;
  state.submission.lastCheckedAt = new Date().toISOString();
  state.submission.error = "";

  if (action === "submission-status" || action === "quote" || action === "indication") {
    state.submission.statusResponse = response;
  }

  if (action === "bind") {
    state.submission.bindResponse = response;
  }
}

function pathSegments(path) {
  return path.split(".").map((segment) => (/^\d+$/.test(segment) ? Number(segment) : segment));
}

function getByPath(object, path) {
  return pathSegments(path).reduce((current, segment) => current?.[segment], object);
}

function setByPath(object, path, value) {
  const segments = pathSegments(path);
  let current = object;
  for (let index = 0; index < segments.length - 1; index += 1) {
    current = current[segments[index]];
  }
  current[segments[segments.length - 1]] = value;
}

function updateDraft(path, value) {
  setByPath(state.draft, path, value);
  state.previewDirty = true;
}

function field(path, label, type = "text", placeholder = "") {
  const value = getByPath(state.draft, path) ?? "";
  return `
    <div class="field">
      <label for="${path}">${label}</label>
      <input id="${path}" name="${path}" data-path="${path}" type="${type}" placeholder="${placeholder}" value="${escapeHtml(value)}" />
    </div>
  `;
}

function selectField(path, label, options, placeholderLabel = "Select one") {
  const currentValue = String(getByPath(state.draft, path) ?? "");
  const optionsMarkup = options
    .map((option) => {
      const value = typeof option === "string" ? option : option.value;
      const displayLabel = typeof option === "string" ? option : option.label;
      const selected = currentValue === String(value) ? "selected" : "";
      return `<option value="${escapeHtml(value)}" ${selected}>${escapeHtml(displayLabel)}</option>`;
    })
    .join("");

  return `
    <div class="field">
      <label for="${path}">${label}</label>
      <select id="${path}" name="${path}" data-path="${path}">
        <option value="">${placeholderLabel}</option>
        ${optionsMarkup}
      </select>
    </div>
  `;
}

function datalistField(path, label, listId, options, placeholder = "") {
  const currentValue = getByPath(state.draft, path) ?? "";
  const optionsMarkup = options
    .map((option) => `<option value="${escapeHtml(typeof option === "string" ? option : option.value)}"></option>`)
    .join("");

  return `
    <div class="field">
      <label for="${path}">${label}</label>
      <input id="${path}" name="${path}" data-path="${path}" list="${listId}" placeholder="${placeholder}" value="${escapeHtml(currentValue)}" />
      <datalist id="${listId}">${optionsMarkup}</datalist>
    </div>
  `;
}

function flagField(path, label, hint = "") {
  const checked = getByPath(state.draft, path) === "Y" ? "checked" : "";
  return `
    <div class="toggle-field">
      <label>
        <span>${label}</span>
        <input type="checkbox" data-path="${path}" data-flag="true" ${checked} />
      </label>
      ${hint ? `<div class="hint">${hint}</div>` : ""}
    </div>
  `;
}

function booleanField(path, label, hint = "") {
  const checked = getByPath(state.draft, path) ? "checked" : "";
  return `
    <div class="toggle-field">
      <label>
        <span>${label}</span>
        <input type="checkbox" data-path="${path}" data-checkbox="true" ${checked} />
      </label>
      ${hint ? `<div class="hint">${hint}</div>` : ""}
    </div>
  `;
}

function countLiveServices() {
  return ["fmcsa", "coverWhale", "mvrNow"].filter((serviceKey) => state.services?.[serviceKey] === "live").length;
}

function getSubmissionDisplayStatus() {
  if (!state.submission.submissionNumber) {
    return "Draft";
  }

  return state.submission.status || "Submitted";
}

function getWorkflowStatusSummary() {
  if (state.errors.length) {
    return `${state.errors.length} validation issue${state.errors.length === 1 ? "" : "s"}`;
  }

  if (state.previewDirty) {
    return "Draft changed";
  }

  return "Ready for action";
}

function renderTopbar() {
  const installSupported = Boolean(state.appShell.installPrompt) && !state.appShell.installed;
  const saveLabel = state.persistence.saving ? "Saving..." : state.persistence.draftId ? "Save Draft" : "Save as Draft";
  const storageLabel = state.persistence.storage?.label || "Local file";

  return `
    <header class="topbar">
      <div class="brand-lockup">
        <a class="brand-mark-link" href="#section-lookup" aria-label="Jump to the start of the intake">
          <img class="brand-mark" src="/brand-mark.svg" alt="" />
        </a>
        <div class="brand-copy">
          <div class="brand-kicker">GreenLite Risk Desk</div>
          <div class="brand-title">Commercial Intake Console</div>
          <div class="brand-subtitle">FMCSA prefill, MVRNow ordering, and CoverWhale submission management</div>
        </div>
      </div>
      <div class="topbar-actions">
        <button data-action="save-draft" ${state.busyAction || state.persistence.saving ? "disabled" : ""}>${saveLabel}</button>
        <button class="ghost" data-action="new-draft" ${state.busyAction || state.persistence.saving ? "disabled" : ""}>Start Fresh</button>
        ${
          installSupported
            ? `<button class="secondary" data-action="install-app">Install Browser App</button>`
            : ""
        }
        <div class="topbar-note">Persistence: ${escapeHtml(storageLabel)}. No automatic bind activity.</div>
      </div>
    </header>
  `;
}

function renderHero() {
  const liveServices = countLiveServices();
  const driverCount = state.draft?.drivers?.length || 0;
  const vehicleCount = state.draft?.vehicles?.length || 0;
  const submissionStatus = getSubmissionDisplayStatus();

  return `
    <section class="hero">
      <article class="hero-card hero-primary">
        <div class="eyebrow">Broker Console</div>
        <div class="hero-headline-row">
          <div>
            <h1>Brokerage-grade fleet intake with a sharper operating desk.</h1>
            <p>
              Run FMCSA prefill, collect the underwriting data humans still need to answer, order driver
              MVRs, and move through indication or quote without bouncing between systems.
            </p>
          </div>
          <div class="hero-mark-panel">
            <img class="hero-mark" src="/brand-mark.svg" alt="" />
          </div>
        </div>
        <div class="hero-note">Designed for live production use in the browser, with installation support for app-style launch on supported browsers.</div>
      </article>
      <aside class="status-card">
        <div>
          <div class="eyebrow">Operations Deck</div>
          <div class="badge-row">
            <span class="badge ${state.services?.fmcsa || "sample"}">FMCSA: ${escapeHtml(state.services?.fmcsa || "sample")}</span>
            <span class="badge ${state.services?.coverWhale || "sample"}">CoverWhale: ${escapeHtml(state.services?.coverWhale || "sample")}</span>
            <span class="badge ${state.services?.mvrNow || "sample"}">MVRNow: ${escapeHtml(state.services?.mvrNow || "sample")}</span>
          </div>
        </div>
        <div class="metric-grid">
          <article class="metric-card">
            <span class="metric-label">Services Live</span>
            <strong>${liveServices}/3</strong>
          </article>
          <article class="metric-card">
            <span class="metric-label">Vehicles</span>
            <strong>${vehicleCount}</strong>
          </article>
          <article class="metric-card">
            <span class="metric-label">Drivers</span>
            <strong>${driverCount}</strong>
          </article>
          <article class="metric-card">
            <span class="metric-label">Submission</span>
            <strong>${escapeHtml(submissionStatus)}</strong>
          </article>
        </div>
        <p>${state.lookupStatus || "Start with DOT prefill, then move through underwriting, driver screening, and submission control."}</p>
      </aside>
    </section>
  `;
}

function renderLookupSection() {
  return `
    <section class="section-card" id="section-lookup">
      <div class="section-head">
        <div>
          <h2>1. FMCSA Prefill</h2>
          <p>Use the DOT number to pull carrier basics, then let the consumer confirm or edit anything stale.</p>
        </div>
      </div>
      <div class="lookup-row">
        ${field("lookup.dotNumber", "DOT number", "text", "1981247")}
        <div class="field">
          <label>&nbsp;</label>
          <button data-action="lookup-fmcsa" ${state.busyAction === "lookup" ? "disabled" : ""}>Lookup FMCSA</button>
        </div>
      </div>
    </section>
  `;
}

function renderBusinessSection() {
  const additionalInsuredCards = state.draft.additionalInsureds
    .map(
      (additionalInsured, index) => `
        <div class="array-card">
          <div class="array-title">
            <h3>Additional insured ${index + 1}</h3>
            <button class="secondary" data-action="remove-item" data-array="additionalInsureds" data-index="${index}">Remove</button>
          </div>
          <div class="grid cols-4">
            ${field(`additionalInsureds.${index}.Name`, "Name")}
            ${field(`additionalInsureds.${index}.Street`, "Street")}
            ${field(`additionalInsureds.${index}.City`, "City")}
            ${field(`additionalInsureds.${index}.State`, "State")}
            ${field(`additionalInsureds.${index}.Zip`, "ZIP")}
          </div>
        </div>
      `
    )
    .join("");

  return `
    <section class="section-card" id="section-business">
      <div class="section-head">
        <div>
          <h2>2. Business + Contact</h2>
          <p>FMCSA may prefill these, but the consumer should still confirm them.</p>
        </div>
      </div>
      <div class="grid cols-2">
        ${field("business.legalName", "Legal business name")}
        ${selectField("business.entityType", "Entity type", state.options.entityTypeOptions)}
        ${field("business.dbaName", "DBA name")}
        ${field("business.ownerName", "Owner name")}
        ${field("business.email", "Business email", "email")}
        ${field("business.yearsInBusiness", "Years in business", "number")}
        ${field("business.monthsInBusiness", "Months in business", "number")}
        ${field("business.contactFirstName", "Insurance contact first name")}
        ${field("business.contactLastName", "Insurance contact last name")}
        ${field("business.contactPhone", "Insurance contact phone", "tel")}
        ${field("business.contactEmail", "Insurance contact email", "email")}
      </div>
      <div class="divider"></div>
      <div class="section-head">
        <div>
          <h3>Additional insureds</h3>
          <p>Add these only when the insured needs extra named interests carried into the quote payload.</p>
        </div>
        <button class="ghost" data-action="add-item" data-array="additionalInsureds">Add additional insured</button>
      </div>
      ${additionalInsuredCards || '<div class="status-strip">No additional insureds added yet.</div>'}
    </section>
  `;
}

function renderAddressSection() {
  const showMailing = !state.draft.addresses.sameMailingAsGarage;
  const showShipping = !state.draft.addresses.sameShippingAsGarage;

  return `
    <section class="section-card" id="section-addresses">
      <div class="section-head">
        <div>
          <h2>3. Addresses</h2>
          <p>Garage address is required. Mailing and shipping can mirror it unless the consumer says otherwise.</p>
        </div>
      </div>
      <div class="grid cols-3">
        ${field("addresses.garage.street", "Garage street")}
        ${field("addresses.garage.city", "Garage city")}
        ${field("addresses.garage.state", "Garage state")}
        ${field("addresses.garage.zip", "Garage ZIP")}
        ${field("addresses.garage.county", "Garage county")}
        ${field("addresses.garage.country", "Garage country")}
      </div>
      <div class="divider"></div>
      <div class="grid cols-2">
        ${booleanField("addresses.sameMailingAsGarage", "Mailing address is the same as garage")}
        ${booleanField("addresses.sameShippingAsGarage", "Shipping address is the same as garage")}
      </div>
      ${
        showMailing
          ? `
            <div class="divider"></div>
            <div class="subhead">Mailing address</div>
            <div class="grid cols-3">
              ${field("addresses.mailing.street", "Mailing street")}
              ${field("addresses.mailing.city", "Mailing city")}
              ${field("addresses.mailing.state", "Mailing state")}
              ${field("addresses.mailing.zip", "Mailing ZIP")}
              ${field("addresses.mailing.county", "Mailing county")}
              ${field("addresses.mailing.country", "Mailing country")}
            </div>
          `
          : ""
      }
      ${
        showShipping
          ? `
            <div class="divider"></div>
            <div class="subhead">Shipping address</div>
            <div class="grid cols-3">
              ${field("addresses.shipping.street", "Shipping street")}
              ${field("addresses.shipping.city", "Shipping city")}
              ${field("addresses.shipping.state", "Shipping state")}
              ${field("addresses.shipping.zip", "Shipping ZIP")}
              ${field("addresses.shipping.county", "Shipping county")}
              ${field("addresses.shipping.country", "Shipping country")}
            </div>
          `
          : ""
      }
    </section>
  `;
}

function renderCoverageSection() {
  return `
    <section class="section-card" id="section-coverage">
      <div class="section-head">
        <div>
          <h2>4. Coverage Request</h2>
          <p>These are the core underwriting choices FMCSA will not provide.</p>
        </div>
      </div>
      <div class="grid cols-4">
        ${field("coverage.effectiveDate", "Effective date", "date")}
        ${field("limits.limitAutoLiability", "Auto liability limit", "number")}
        ${field("limits.mtcLimit", "Motor truck cargo limit", "number")}
        ${field("limits.limitTowingStorage", "Towing, labor, and storage", "number")}
      </div>
      <div class="toggle-grid">
        ${flagField("coverage.requestAl", "Request AL")}
        ${flagField("coverage.requestApd", "Request APD")}
        ${flagField("coverage.requestMtc", "Request MTC")}
        ${flagField("coverage.requestTgl", "Request TGL")}
        ${flagField("coverage.requestNtl", "Request NTL")}
        ${flagField("limits.trailerInterchange", "Trailer interchange")}
        ${flagField("coverage.optAlPip", "PIP")}
        ${flagField("coverage.optAlUm", "Uninsured motorist")}
        ${flagField("limits.insuredWaiverSubrogation", "Waiver of subrogation")}
        ${flagField("limits.primaryNoncontributoryAL", "Primary noncontributory AL")}
        ${flagField("limits.primaryNoncontributoryTGL", "Primary noncontributory TGL")}
      </div>
      <div class="grid cols-3">
        ${field("limits.trailerInterchangeLimit", "Trailer interchange limit", "number")}
        ${field("limits.nbrOfTrucks", "Truck count", "number")}
        ${field("limits.valueOfTrucks", "Truck total stated value", "number")}
        ${field("limits.nbrOfTrailers", "Trailer count", "number")}
        ${field("limits.valueOfTrailers", "Trailer total stated value", "number")}
      </div>
    </section>
  `;
}

function renderOperationsSection() {
  return `
    <section class="section-card" id="section-operations">
      <div class="section-head">
        <div>
          <h2>5. Operations</h2>
          <p>This is where most of the non-FMCSA underwriting detail lives.</p>
        </div>
      </div>
      <div class="grid cols-4">
        ${selectField("radius.stateOperations", "State operations", state.options.stateOperationOptions)}
        ${field("radius.annualMileage", "Annual mileage", "number")}
        ${datalistField("operations.eldVendorName", "ELD vendor", "eld-vendors", state.options.eldVendors, "Not Sure")}
        ${selectField("operations.dataSharingOption", "Data sharing option", state.options.dataSharingOptions)}
      </div>
      <div class="grid cols-4">
        ${field("radius.radius0_50", "0-50 mile share", "number")}
        ${field("radius.radius51_200", "51-200 mile share", "number")}
        ${field("radius.radius201_500", "201-500 mile share", "number")}
        ${field("radius.radius501", "500+ mile share", "number")}
      </div>
      <div class="toggle-grid">
        ${flagField("operations.opsLocal", "Local")}
        ${flagField("operations.opsIntermediate", "Intermediate")}
        ${flagField("operations.opsLongHaul", "Long haul")}
        ${flagField("operations.opsInterstate", "Interstate")}
        ${flagField("operations.opsHotShot", "Hot shot")}
        ${flagField("operations.opsIntermodalPort", "Intermodal or port")}
        ${flagField("operations.UIIAintermodal", "UIIA intermodal")}
        ${flagField("operations.opsDumpTruckOther", "Dump truck other")}
        ${flagField("operations.opsDumpTruckSandGravel", "Dump truck sand or gravel")}
        ${flagField("operations.opsEndDumper", "End dumper")}
        ${flagField("operations.opsLogging", "Logging")}
        ${flagField("operations.opsRefrigirated", "Refrigerated")}
        ${flagField("operations.opsOversizedOvernight", "Oversized or overweight")}
        ${flagField("operations.opsAutomobileHauler", "Automobile hauler")}
        ${flagField("operations.opsHouseholdGoods", "Household goods")}
        ${flagField("operations.opsTanker", "Tanker")}
        ${flagField("operations.filingsAlFederal", "Federal filings")}
        ${flagField("operations.filingsAlState", "State filings")}
        ${flagField("operations.priorInsuranceCancelledNonrenewed", "Prior insurance canceled or non-renewed")}
        ${flagField("operations.bankruptcies", "Bankruptcies")}
        ${flagField("operations.personalUseOfVehicle", "Personal use of vehicle")}
        ${flagField("operations.driverTrainingProgram", "Driver training program")}
        ${flagField("operations.mvrProgram", "MVR program")}
        ${flagField("operations.safetyProgram", "Safety program")}
        ${flagField("operations.lossControlProgram", "Loss control program")}
        ${flagField("commoditiesRefrigeration", "Commodity refrigeration")}
      </div>
    </section>
  `;
}

function renderVehiclesSection() {
  const cards = state.draft.vehicles
    .map(
      (vehicle, index) => `
        <div class="array-card">
          <div class="array-title">
            <h3>Vehicle ${index + 1}</h3>
            ${
              state.draft.vehicles.length > 1
                ? `<button class="secondary" data-action="remove-item" data-array="vehicles" data-index="${index}">Remove</button>`
                : ""
            }
          </div>
          <div class="grid cols-4">
            ${field(`vehicles.${index}.vin`, "VIN")}
            ${field(`vehicles.${index}.year`, "Year", "number")}
            ${field(`vehicles.${index}.make`, "Make")}
            ${field(`vehicles.${index}.model`, "Model")}
            ${field(`vehicles.${index}.value`, "Stated value", "number")}
            ${selectField(`vehicles.${index}.classKey`, "Class", state.options.vehicleClasses)}
            ${selectField(`vehicles.${index}.bodyTypeKey`, "Body type", state.options.vehicleBodyTypes)}
            ${selectField(`vehicles.${index}.ownershipType`, "Ownership type", state.options.vehicleOwnershipTypes)}
            ${selectField(`vehicles.${index}.radiusKey`, "Radius bucket", state.options.radiusKeys)}
            ${selectField(`vehicles.${index}.deductibleType`, "Deductible type", state.options.deductibleTypeOptions)}
            ${field(`vehicles.${index}.deductible`, "Comprehensive deductible", "number")}
            ${field(`vehicles.${index}.deductibleCollision`, "Collision deductible", "number")}
            ${field(`vehicles.${index}.customDeductible`, "Custom deductible", "number")}
            ${field(`vehicles.${index}.lossPayee`, "Loss payee")}
          </div>
          <div class="toggle-grid">
            ${flagField(`vehicles.${index}.includeAPDTowing`, "Include APD towing")}
            ${flagField(`vehicles.${index}.leasedToOwnerOperator`, "Leased to owner operator")}
            ${flagField(`vehicles.${index}.garagedAtAddress`, "Garaged at listed address")}
          </div>
        </div>
      `
    )
    .join("");

  return `
    <section class="section-card" id="section-vehicles">
      <div class="section-head">
        <div>
          <h2>6. Vehicles</h2>
          <p>Consumers fill in these coverage-level details. FMCSA usually does not have them in the right shape.</p>
        </div>
        <button class="ghost" data-action="add-item" data-array="vehicles">Add vehicle</button>
      </div>
      ${cards}
    </section>
  `;
}

function renderTrailersSection() {
  const cards = state.draft.trailers
    .map(
      (trailer, index) => `
        <div class="array-card">
          <div class="array-title">
            <h3>Trailer ${index + 1}</h3>
            <button class="secondary" data-action="remove-item" data-array="trailers" data-index="${index}">Remove</button>
          </div>
          <div class="grid cols-4">
            ${field(`trailers.${index}.vin`, "VIN")}
            ${field(`trailers.${index}.year`, "Year", "number")}
            ${field(`trailers.${index}.make`, "Make")}
            ${field(`trailers.${index}.model`, "Model")}
            ${field(`trailers.${index}.value`, "Stated value", "number")}
            ${selectField(`trailers.${index}.bodyTypeKey`, "Body type", state.options.trailerBodyTypes)}
            ${selectField(`trailers.${index}.deductibleType`, "Deductible type", state.options.deductibleTypeOptions)}
            ${field(`trailers.${index}.customDeductible`, "Custom deductible", "number")}
            ${field(`trailers.${index}.lossPayee`, "Loss payee")}
          </div>
        </div>
      `
    )
    .join("");

  return `
    <section class="section-card" id="section-trailers">
      <div class="section-head">
        <div>
          <h2>7. Trailers</h2>
          <p>Add trailers only when they need to be covered. The totals still flow into the final payload.</p>
        </div>
        <button class="ghost" data-action="add-item" data-array="trailers">Add trailer</button>
      </div>
      ${cards || '<div class="status-strip">No trailers added yet.</div>'}
    </section>
  `;
}

function renderDriversSection() {
  const mvrNowStateOptions = getMvrNowStateOptions().map((option) => ({
    value: option.id,
    label: formatMvrNowStateLabel(option)
  }));
  const metadataSummary = buildMvrNowMetadataSummary();
  const cards = state.draft.drivers
    .map(
      (driver, index) => {
        const mvrResult = state.mvrNow.results[index];
        const requirements = getMvrNowRequirementsForDriver(driver);
        const selectedStateOption = requirements.stateOption;
        const pricingSummary = describeMvrNowPricing(selectedStateOption);
        const resultSummary = buildMvrNowResultSummary(mvrResult);
        const fieldRequirementSummary = selectedStateOption
          ? [
              selectedStateOption.fieldRequirements?.firstName ? "first name" : "",
              selectedStateOption.fieldRequirements?.lastName ? "last name" : "",
              selectedStateOption.fieldRequirements?.licenseNumber ? "license number" : "",
              selectedStateOption.fieldRequirements?.dateOfBirth ? "date of birth" : "",
              selectedStateOption.fieldRequirements?.gender ? "gender" : ""
            ]
              .filter(Boolean)
              .join(", ")
          : "";

        return `
          <div class="array-card">
            <div class="array-title">
              <h3>Driver ${index + 1}</h3>
              ${
                state.draft.drivers.length > 1
                  ? `<button class="secondary" data-action="remove-item" data-array="drivers" data-index="${index}">Remove</button>`
                  : ""
              }
            </div>
            <div class="grid cols-4">
              ${field(`drivers.${index}.firstName`, "First name")}
              ${field(`drivers.${index}.lastName`, "Last name")}
              ${selectField(`drivers.${index}.gender`, "Gender", state.options.driverGenderOptions)}
              ${field(`drivers.${index}.licenseState`, "License state")}
              ${field(`drivers.${index}.licenseNumber`, "License number")}
              ${field(`drivers.${index}.dateOfBirth`, "Date of birth", "date")}
              ${field(`drivers.${index}.dateOfHire`, "Date of hire", "date")}
              ${field(`drivers.${index}.yearsExperience`, "Years experience", "number")}
              ${field(`drivers.${index}.monthsExperience`, "Months experience", "number")}
              ${selectField(`drivers.${index}.eligibility`, "Eligibility", state.options.driverEligibilityOptions)}
              ${field(`drivers.${index}.accidents_total`, "Accidents", "number")}
              ${field(`drivers.${index}.violations_total`, "Violations", "number")}
              ${field(`drivers.${index}.suspensions_total`, "Suspensions", "number")}
              ${field(`drivers.${index}.major_violations_total`, "Major violations", "number")}
            </div>
            <div class="divider"></div>
            <div class="subhead">MVRNow</div>
            ${
              state.mvrNow.loadingMetadata
                ? `<div class="status-strip">Loading MVRNow state and report options...</div>`
                : state.mvrNow.metadataError
                  ? `<div class="status-strip warning-strip">${escapeHtml(state.mvrNow.metadataError)}</div>`
                  : ""
            }
            <div class="grid cols-4">
              ${selectField(
                `drivers.${index}.mvrNow.stateOptionId`,
                "State + report type",
                mvrNowStateOptions,
                state.mvrNow.metadata ? "Select an MVRNow report" : "MVRNow metadata unavailable"
              )}
              ${field(`drivers.${index}.mvrNow.dppaCode`, "DPPA code")}
              ${field(`drivers.${index}.mvrNow.reference`, "Reference ID")}
              ${field(
                `drivers.${index}.mvrNow.requestorCode`,
                requirements.requestorCodeRequired ? "Requestor code (required)" : "Requestor code"
              )}
              ${field(`drivers.${index}.mvrNow.ssn`, "SSN")}
            </div>
            <div class="toggle-grid">
              ${booleanField(
                `drivers.${index}.mvrNow.releaseFormOnFile`,
                "Signed release form is already on file",
                "MVRNow allows ordering without uploading the form in most cases, but you should still keep it on file."
              )}
            </div>
            ${
              selectedStateOption
                ? `
                  <div class="status-strip">
                    ${escapeHtml(
                      `${formatMvrNowStateName(selectedStateOption)} selected.${
                        pricingSummary ? ` ${pricingSummary}.` : ""
                      }${
                        fieldRequirementSummary ? ` Required fields: ${fieldRequirementSummary}.` : ""
                      }${requirements.requestorCodeRequired ? " Requestor code is required for this state." : ""}`
                    )}
                  </div>
                `
                : `<div class="status-strip">Choose an MVRNow state/report to prepare a driver order.</div>`
            }
            ${requirements.note ? `<div class="hint">${escapeHtml(requirements.note)}</div>` : ""}
            ${renderMvrNowForms(requirements.forms)}
            <div class="button-row">
              <button
                class="secondary"
                data-action="order-mvrnow"
                data-index="${index}"
                ${
                  state.busyAction ||
                  state.mvrNow.loadingMetadata ||
                  state.mvrNow.orderingDriverIndex !== null ||
                  !selectedStateOption
                    ? "disabled"
                    : ""
                }
              >
                ${
                  state.mvrNow.orderingDriverIndex === index
                    ? "Ordering MVR..."
                    : selectedStateOption
                      ? `Order ${escapeHtml(selectedStateOption.stateCode)} MVR`
                      : "Order MVR"
                }
              </button>
            </div>
            ${
              mvrResult
                ? `
                  <div class="status-strip">
                    ${escapeHtml(
                      `Latest MVR status: ${mvrResult.status || "unknown"}${
                        mvrResult.referenceId ? ` (${mvrResult.referenceId})` : ""
                      }.`
                    )}
                  </div>
                  ${resultSummary ? `<div class="hint">${escapeHtml(resultSummary)}</div>` : ""}
                  ${mvrResult.reportUrl ? `<div class="link-row"><a class="text-link" href="${escapeHtml(mvrResult.reportUrl)}" target="_blank" rel="noreferrer noopener">Open MVR report</a></div>` : ""}
                `
                : ""
            }
          </div>
        `;
      }
    )
    .join("");

  return `
    <section class="section-card" id="section-drivers">
      <div class="section-head">
        <div>
          <h2>8. Drivers + MVRNow</h2>
          <p>Driver details remain a human-input step, and each driver can now order an MVRNow report from the same screen.</p>
        </div>
        <div class="button-row">
          <button class="ghost" data-action="reload-mvrnow" ${state.mvrNow.loadingMetadata ? "disabled" : ""}>
            ${state.mvrNow.loadingMetadata ? "Refreshing MVRNow..." : "Reload MVRNow options"}
          </button>
          <button class="ghost" data-action="add-item" data-array="drivers">Add driver</button>
        </div>
      </div>
      ${
        state.mvrNow.loadingMetadata && !state.mvrNow.metadata
          ? `<div class="status-strip">Loading MVRNow state and report options...</div>`
          : ""
      }
      ${
        state.mvrNow.metadataError
          ? `<div class="status-strip warning-strip">${escapeHtml(formatMvrNowMetadataError(state.mvrNow.metadataError))}</div>`
          : ""
      }
      ${metadataSummary ? `<div class="status-strip">${escapeHtml(metadataSummary)}</div>` : ""}
      ${cards}
    </section>
  `;
}

function renderCommoditiesSection() {
  const cards = state.draft.commodities
    .map(
      (commodity, index) => `
        <div class="array-card">
          <div class="array-title">
            <h3>Commodity ${index + 1}</h3>
            ${
              state.draft.commodities.length > 1
                ? `<button class="secondary" data-action="remove-item" data-array="commodities" data-index="${index}">Remove</button>`
                : ""
            }
          </div>
          <div class="grid cols-2">
            ${datalistField(
              `commodities.${index}.commodityKey`,
              "Commodity key",
              `commodity-options-${index}`,
              state.options.commodityOptions,
              "general_merchandise"
            )}
            ${field(`commodities.${index}.commodityPercentage`, "Load percentage", "number")}
          </div>
        </div>
      `
    )
    .join("");

  const terminals = state.draft.terminals
    .map(
      (terminal, index) => `
        <div class="array-card">
          <div class="array-title">
            <h3>Terminal ${index + 1}</h3>
            ${
              state.draft.terminals.length > 1
                ? `<button class="secondary" data-action="remove-item" data-array="terminals" data-index="${index}">Remove</button>`
                : ""
            }
          </div>
          <div class="grid cols-4">
            ${field(`terminals.${index}.terminalStreet`, "Street")}
            ${field(`terminals.${index}.terminalCity`, "City")}
            ${field(`terminals.${index}.terminalState`, "State")}
            ${field(`terminals.${index}.terminalZip`, "ZIP")}
            ${field(`terminals.${index}.terminalCounty`, "County")}
          </div>
        </div>
      `
    )
    .join("");

  return `
    <section class="section-card" id="section-commodities">
      <div class="section-head">
        <div>
          <h2>9. Commodities + Terminals</h2>
          <p>Commodity percentages must total 100 before the backend will build a quote payload.</p>
        </div>
      </div>
      <div class="array-actions">
        <button class="ghost" data-action="add-item" data-array="commodities">Add commodity</button>
        <button class="ghost" data-action="add-item" data-array="terminals">Add terminal</button>
      </div>
      ${cards}
      <div class="divider"></div>
      ${terminals}
    </section>
  `;
}

function renderLossSection() {
  const cards = state.draft.losses
    .map(
      (loss, index) => `
        <div class="array-card">
          <div class="array-title">
            <h3>Loss year ${index + 1}</h3>
          </div>
          <div class="grid cols-4">
            ${field(`losses.${index}.lossAlCount`, "AL count", "number")}
            ${field(`losses.${index}.lossAlPaid`, "AL paid", "number")}
            ${field(`losses.${index}.lossApdCount`, "APD count", "number")}
            ${field(`losses.${index}.lossApdPaid`, "APD paid", "number")}
            ${field(`losses.${index}.lossMtcCount`, "MTC count", "number")}
            ${field(`losses.${index}.lossMtcPaid`, "MTC paid", "number")}
            ${field(`losses.${index}.lossTglCount`, "TGL count", "number")}
            ${field(`losses.${index}.lossTglPaid`, "TGL paid", "number")}
            ${field(`losses.${index}.lossNtlCount`, "NTL count", "number")}
            ${field(`losses.${index}.lossNtlPaid`, "NTL paid", "number")}
          </div>
        </div>
      `
    )
    .join("");

  return `
    <section class="section-card" id="section-losses">
      <div class="section-head">
        <div>
          <h2>10. Loss History</h2>
          <p>The docs bundle calls for year-by-year loss counts and paid amounts.</p>
        </div>
      </div>
      ${cards}
    </section>
  `;
}

function renderActionSection() {
  const submissionNumber = state.submission.submissionNumber;
  const submissionStatus = state.submission.status || "No submission yet";
  const pendingStatus = state.submission.pendingStatus;
  const quotePdf = state.submission.quotePdf;
  const quoteIsStale = submissionNumber && isQuotedStatus(submissionStatus, quotePdf) && state.previewDirty;
  const canBind =
    submissionNumber &&
    isQuotedStatus(submissionStatus, quotePdf) &&
    !isBindInFlightStatus(submissionStatus, pendingStatus) &&
    !quoteIsStale;
  const pollingLabel = state.submission.polling ? "Stop polling" : "Start polling";
  const pollingAction = state.submission.polling ? "stop-polling" : "start-polling";
  const statusMessage = state.submission.polling
    ? `Auto-refreshing submission status every ${POLL_INTERVAL_MS / 1000} seconds.`
    : "Status polling is currently paused.";
  const pendingSummary = pendingStatus && !/^none$/i.test(pendingStatus) ? `Pending status: ${pendingStatus}. ` : "";
  const bindHint = submissionNumber
    ? isBindInFlightStatus(submissionStatus, pendingStatus)
      ? "Bind has already been requested or completed for this submission."
      : quoteIsStale
        ? "The draft changed after the latest quote. Generate a fresh quote before requesting bind."
      : canBind
        ? "This submission is quote-ready and can be sent to bind."
        : "Request bind becomes available once the submission is quote-ready."
    : 'Generate an indication or quote to create a submission number.';

  return `
    <section class="section-card" id="section-submit">
      <div class="section-head">
        <div>
          <h2>11. Review + Submit</h2>
          <p>Build the payload first, then manage the resulting submission, status checks, quote PDF, and bind request from one place.</p>
        </div>
      </div>
      <div class="button-row">
        <button data-action="preview" ${state.busyAction ? "disabled" : ""}>Build payload</button>
        <button data-action="indication" ${state.busyAction ? "disabled" : ""}>Get indication</button>
        <button data-action="quote" ${state.busyAction ? "disabled" : ""}>Generate quote</button>
        ${
          submissionNumber
            ? `<button class="secondary" data-action="submission-status" ${
                state.busyAction || state.submission.checkingStatus ? "disabled" : ""
              }>${state.submission.checkingStatus ? "Checking status..." : "Refresh status"}</button>`
            : ""
        }
        ${
          submissionNumber
            ? `<button class="ghost" data-action="${pollingAction}" ${state.busyAction ? "disabled" : ""}>${pollingLabel}</button>`
            : ""
        }
        ${
          canBind
            ? `<button data-action="bind" ${state.busyAction ? "disabled" : ""}>Request bind</button>`
            : ""
        }
      </div>
      <div class="divider"></div>
      ${
        submissionNumber
          ? `
            <div class="grid cols-3 submission-grid">
              <article class="summary-card">
                <span class="summary-label">Submission Number</span>
                <strong>${escapeHtml(submissionNumber)}</strong>
                <div class="muted">Last action: ${escapeHtml(state.submission.lastAction || "n/a")}</div>
              </article>
              <article class="summary-card">
                <span class="summary-label">Current Status</span>
                <strong>${escapeHtml(submissionStatus)}</strong>
                <div class="muted">${escapeHtml(`${pendingSummary}${bindHint}`)}</div>
              </article>
              <article class="summary-card">
                <span class="summary-label">Last Status Check</span>
                <strong>${escapeHtml(formatDateTime(state.submission.lastCheckedAt))}</strong>
                <div class="muted">${escapeHtml(statusMessage)}</div>
              </article>
            </div>
            ${
              quotePdf
                ? `<div class="link-row"><a class="text-link" href="${escapeHtml(quotePdf)}" target="_blank" rel="noreferrer noopener">Open quote PDF</a></div>`
                : ""
            }
            ${
              state.submission.bindResponse
                ? `<div class="status-strip">Latest bind result: ${escapeHtml(state.submission.bindResponse.status || "completed")}</div>`
                : ""
            }
            ${
              state.submission.error
                ? `<div class="status-strip warning-strip">Status update issue: ${escapeHtml(state.submission.error)}</div>`
                : ""
            }
          `
          : `<div class="status-strip">Generate an indication or quote to create a submission number, then you can refresh status, open the quote PDF, and request bind from this section.</div>`
      }
    </section>
  `;
}

function renderDraftDesk() {
  const currentDraftLabel = state.persistence.draftId ? state.persistence.draftId.slice(0, 8) : "Unsaved";
  const saveMessage = state.persistence.saveMessage
    ? `<div class="status-strip">${escapeHtml(state.persistence.saveMessage)}</div>`
    : `<div class="status-strip">Save a draft to keep carrier intake, submission status, and desk work recoverable.</div>`;
  const recentDraftsMarkup = state.persistence.recentDrafts.length
    ? state.persistence.recentDrafts
        .map(
          (draft) => `
            <button class="draft-item" data-action="load-draft" data-id="${escapeHtml(draft.id)}" ${
              state.persistence.loadingDraftId === draft.id ? "disabled" : ""
            }>
              <span>
                <strong>${escapeHtml(draft.title)}</strong>
                <small>${escapeHtml(draft.submissionStatus || "Draft")} • ${escapeHtml(draft.dotNumber || "No DOT")}</small>
              </span>
              <small>${escapeHtml(formatSavedAt(draft.updatedAt))}</small>
            </button>
          `
        )
        .join("")
    : `<div class="status-strip">No saved drafts yet.</div>`;

  return `
    <section class="sidebar-card">
      <div class="sidebar-head">
        <h3>Draft Desk</h3>
        <span class="sidebar-tag">${escapeHtml(state.persistence.storage?.label || "Local file")}</span>
      </div>
      <div class="draft-meta">
        <div class="snapshot-card">
          <span class="summary-label">Current Draft</span>
          <strong>${escapeHtml(currentDraftLabel)}</strong>
        </div>
        <div class="snapshot-card">
          <span class="summary-label">Submission</span>
          <strong>${escapeHtml(getSubmissionDisplayStatus())}</strong>
        </div>
      </div>
      <div class="button-row compact">
        <button data-action="save-draft" ${state.busyAction || state.persistence.saving ? "disabled" : ""}>${
          state.persistence.saving ? "Saving..." : "Save Draft"
        }</button>
        <button class="ghost" data-action="new-draft" ${state.busyAction || state.persistence.saving ? "disabled" : ""}>New Draft</button>
      </div>
      ${saveMessage}
      <div class="sidebar-head draft-subhead">
        <h3>Recent Drafts</h3>
        <span class="sidebar-tag">${state.persistence.recentDrafts.length}</span>
      </div>
      <div class="draft-list">${recentDraftsMarkup}</div>
    </section>
  `;
}

function renderActivityFeed() {
  const activitiesMarkup = state.persistence.recentActivity.length
    ? state.persistence.recentActivity
        .map(
          (activity) => `
            <article class="activity-item">
              <div class="activity-line">
                <strong>${escapeHtml(activity.action)}</strong>
                <small>${escapeHtml(formatSavedAt(activity.createdAt))}</small>
              </div>
              <div class="muted">
                ${escapeHtml(
                  [activity.service, activity.status || activity.message || activity.error].filter(Boolean).join(" • ")
                )}
              </div>
              ${
                activity.submissionNumber
                  ? `<div class="muted">Submission ${escapeHtml(activity.submissionNumber)}</div>`
                  : ""
              }
            </article>
          `
        )
        .join("")
    : `<div class="status-strip">${
        state.persistence.draftId ? "Saved activity for this draft will appear here." : "Save a draft to start an audit trail."
      }</div>`;

  return `
    <section class="sidebar-card">
      <div class="sidebar-head">
        <h3>${state.persistence.draftId ? "Draft Activity" : "Recent Activity"}</h3>
        <span class="sidebar-tag">${state.persistence.recentActivity.length}</span>
      </div>
      <div class="activity-list">${activitiesMarkup}</div>
    </section>
  `;
}

function renderSidebar() {
  const workflowLinks = sectionCatalog
    .map(
      (section) => `
        <a class="section-link" href="#${section.id}">
          <span class="section-link-step">${section.step}</span>
          <span class="section-link-copy">
            <strong>${section.title}</strong>
            <small>${section.detail}</small>
          </span>
        </a>
      `
    )
    .join("");

  return `
    <aside class="sidebar">
      ${renderDraftDesk()}
      <section class="sidebar-card">
        <div class="sidebar-head">
          <h3>Workflow Map</h3>
          <span class="sidebar-tag">11 sections</span>
        </div>
        <nav class="section-nav">${workflowLinks}</nav>
      </section>
      <section class="sidebar-card">
        <div class="sidebar-head">
          <h3>Desk Snapshot</h3>
          <span class="sidebar-tag">${escapeHtml(getWorkflowStatusSummary())}</span>
        </div>
        <div class="snapshot-grid">
          <article class="snapshot-card">
            <span class="summary-label">Vehicles</span>
            <strong>${state.draft.vehicles.length}</strong>
          </article>
          <article class="snapshot-card">
            <span class="summary-label">Drivers</span>
            <strong>${state.draft.drivers.length}</strong>
          </article>
          <article class="snapshot-card">
            <span class="summary-label">Commodities</span>
            <strong>${state.draft.commodities.length}</strong>
          </article>
          <article class="snapshot-card">
            <span class="summary-label">Submission</span>
            <strong>${escapeHtml(getSubmissionDisplayStatus())}</strong>
          </article>
        </div>
      </section>
      <section class="sidebar-card">
        <div class="sidebar-head">
          <h3>Validation</h3>
          <span class="sidebar-tag">${state.errors.length ? `${state.errors.length} issue${state.errors.length === 1 ? "" : "s"}` : "Clean"}</span>
        </div>
        ${
          state.errors.length
            ? `<ul class="error-list">${state.errors.map((error) => `<li>${escapeHtml(error)}</li>`).join("")}</ul>`
            : `<div class="status-strip">${state.previewDirty ? "Draft changed. Rebuild the payload when ready." : "No validation errors returned yet."}</div>`
        }
      </section>
      ${renderActivityFeed()}
      <section class="sidebar-card">
        <div class="sidebar-head">
          <h3>Payload Preview</h3>
          <span class="sidebar-tag">CoverWhale JSON</span>
        </div>
        <pre>${escapeHtml(state.preview ? JSON.stringify(state.preview, null, 2) : 'Click "Build payload" to see the CoverWhale request body.')}</pre>
      </section>
      <section class="sidebar-card">
        <div class="sidebar-head">
          <h3>Latest Response</h3>
          <span class="sidebar-tag">${escapeHtml(state.submission.lastAction || "idle")}</span>
        </div>
        <pre>${escapeHtml(state.lastResponse ? JSON.stringify(state.lastResponse, null, 2) : "No API action has been run yet.")}</pre>
      </section>
    </aside>
  `;
}

function render() {
  if (!state.draft || !state.options) {
    app.innerHTML = `
      ${renderTopbar()}
      <section class="hero">
        <article class="hero-card hero-primary">
          <div class="eyebrow">Loading</div>
          <h1>Preparing the intake workspace.</h1>
          <p>Pulling draft defaults, option sets, and live service status.</p>
        </article>
      </section>
    `;
    return;
  }

  app.innerHTML = `
    ${renderTopbar()}
    ${renderHero()}
    <div class="workspace">
      <main class="panel panel-stack">
        ${renderLookupSection()}
        ${renderBusinessSection()}
        ${renderAddressSection()}
        ${renderCoverageSection()}
        ${renderOperationsSection()}
        ${renderVehiclesSection()}
        ${renderTrailersSection()}
        ${renderDriversSection()}
        ${renderCommoditiesSection()}
        ${renderLossSection()}
        ${renderActionSection()}
      </main>
      ${renderSidebar()}
    </div>
  `;
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json"
    },
    ...options
  });

  const payload = await response.json();
  if (!response.ok) {
    const error = new Error(payload.error || "Request failed.");
    error.payload = payload;
    throw error;
  }

  return payload;
}

async function handleInstallApp() {
  const promptEvent = state.appShell.installPrompt;
  if (!promptEvent) {
    return;
  }

  state.appShell.installPrompt = null;
  render();

  try {
    await promptEvent.prompt();
    await promptEvent.userChoice;
  } catch {
    // Keep the UI steady even when the browser declines or cancels the install prompt.
  }
}

function registerShellServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    return;
  }

  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/service-worker.js").catch(() => {});
  });
}

function scheduleSubmissionPoll() {
  clearSubmissionPollingTimer();
  if (!state.submission.polling || !state.submission.submissionNumber) {
    return;
  }

  submissionPollTimer = window.setTimeout(() => {
    submissionPollTimer = null;
    void refreshSubmissionStatus({ quiet: true, continuePolling: true });
  }, POLL_INTERVAL_MS);
}

function startSubmissionPolling() {
  if (!state.submission.submissionNumber) {
    return;
  }

  state.submission.polling = true;
  state.submission.error = "";
  render();
  void refreshSubmissionStatus({ quiet: true, continuePolling: true });
}

async function refreshSubmissionStatus({ quiet = false, continuePolling = state.submission.polling } = {}) {
  const submissionNumber = state.submission.submissionNumber;
  if (!submissionNumber || state.submission.checkingStatus) {
    return;
  }

  state.submission.checkingStatus = true;
  state.submission.error = "";
  if (!quiet) {
    render();
  }

  try {
    const draftIdQuery = state.persistence.draftId ? `?draftId=${encodeURIComponent(state.persistence.draftId)}` : "";
    const payload = await requestJson(`/api/coverwhale/submission/${encodeURIComponent(submissionNumber)}${draftIdQuery}`);
    const response = payload.response || payload;
    syncSubmissionFromResponse("submission-status", response);
    syncPersistenceCollections(payload);
    state.lastResponse = response;
    if (!quiet) {
      state.errors = [];
    }
  } catch (error) {
    const message = error.payload?.error || error.message;
    state.submission.error = message;
    if (!quiet) {
      state.errors = error.payload?.errors || [message];
      state.lastResponse = error.payload || { error: message };
    }
  } finally {
    state.submission.checkingStatus = false;
    if (continuePolling && state.submission.polling) {
      scheduleSubmissionPoll();
    }
    render();
  }
}

async function loadMvrNowMetadata({ quiet = false, forceRefresh = false } = {}) {
  state.mvrNow.loadingMetadata = true;
  state.mvrNow.metadataError = "";
  if (!quiet) {
    render();
  }

  try {
    const query = forceRefresh ? "?refresh=1" : "";
    const payload = await requestJson(`/api/mvrnow/metadata${query}`);
    state.mvrNow.metadata = payload.metadata;
    syncDraftMvrNowSelections();
    state.mvrNow.metadataError = "";
  } catch (error) {
    state.mvrNow.metadataError = error.payload?.error || error.message;
  } finally {
    state.mvrNow.loadingMetadata = false;
    if (!quiet) {
      render();
    }
  }
}

async function bootstrap() {
  const [draftResponse, optionsResponse] = await Promise.all([requestJson("/api/draft"), requestJson("/api/options")]);
  state.options = optionsResponse;
  applyWorkspacePayload(draftResponse, { notice: "Workspace ready." });
  render();
  void loadMvrNowMetadata({ quiet: true }).then(() => render());
}

async function handleSaveDraft() {
  if (!state.draft) {
    return;
  }

  state.persistence.saving = true;
  render();

  try {
    const payload = await requestJson("/api/drafts", {
      method: "POST",
      body: JSON.stringify({
        draftId: state.persistence.draftId,
        draft: state.draft,
        submission: getSubmissionSnapshot()
      })
    });
    syncPersistenceCollections(payload);
    state.persistence.saveMessage = `Saved ${payload.summary.title} at ${formatSavedAt(payload.summary.updatedAt)}.`;
    state.errors = [];
  } catch (error) {
    state.errors = error.payload?.errors || [error.payload?.error || error.message];
    state.persistence.saveMessage = "Draft save failed.";
  } finally {
    state.persistence.saving = false;
    render();
  }
}

async function handleLoadDraft(draftId) {
  if (!draftId) {
    return;
  }

  state.persistence.loadingDraftId = draftId;
  render();

  try {
    const payload = await requestJson(`/api/drafts/${encodeURIComponent(draftId)}`);
    applyWorkspacePayload(payload, {
      notice: `Loaded ${payload.summary.title}.`
    });
  } catch (error) {
    state.errors = error.payload?.errors || [error.payload?.error || error.message];
  } finally {
    state.persistence.loadingDraftId = "";
    render();
  }
}

async function handleNewDraft() {
  state.persistence.loadingDraftId = "new";
  render();

  try {
    const payload = await requestJson("/api/draft");
    applyWorkspacePayload(payload, {
      notice: "Started a fresh draft."
    });
  } catch (error) {
    state.errors = error.payload?.errors || [error.payload?.error || error.message];
  } finally {
    state.persistence.loadingDraftId = "";
    render();
  }
}

async function handleLookup() {
  const dotNumber = state.draft.lookup.dotNumber;
  if (!dotNumber) {
    state.errors = ["Enter a DOT number before running the FMCSA lookup."];
    render();
    return;
  }

  state.busyAction = "lookup";
  state.lookupStatus = "Running FMCSA lookup...";
  render();

  try {
    const draftIdQuery = state.persistence.draftId ? `?draftId=${encodeURIComponent(state.persistence.draftId)}` : "";
    const payload = await requestJson(`/api/fmcsa/${encodeURIComponent(dotNumber)}${draftIdQuery}`);
    stopSubmissionPolling({ shouldRender: false });
    resetSubmissionState();
    applyWorkspacePayload(payload, {
      notice: `FMCSA lookup completed in ${payload.lookup.source} mode for DOT ${dotNumber}.`
    });
    state.mvrNow.results = {};
    state.lastResponse = payload.lookup;
  } catch (error) {
    state.errors = error.payload?.errors || [error.message];
    state.lookupStatus = "FMCSA lookup failed.";
  } finally {
    state.busyAction = "";
    render();
  }
}

async function runCoverWhaleAction(action) {
  state.busyAction = action;
  let shouldStartPolling = false;
  render();

  try {
    const payload = await requestJson(`/api/coverwhale/${action}`, {
      method: "POST",
      body: JSON.stringify({
        draft: state.draft,
        draftId: state.persistence.draftId,
        submission: getSubmissionSnapshot()
      })
    });
    const response = payload.response || payload;
    state.preview = payload.request || payload.payload;
    state.lastResponse = response;
    state.errors = [];
    state.previewDirty = false;
    syncPersistenceCollections(payload);
    if (action === "quote" || action === "indication") {
      syncSubmissionFromResponse(action, response);
      if (payload.submission?.lastCheckedAt) {
        state.submission.lastCheckedAt = payload.submission.lastCheckedAt;
      }
      shouldStartPolling = action === "quote" && Boolean(response?.submission_number);
    }
  } catch (error) {
    state.errors = error.payload?.errors || [error.message];
    state.lastResponse = error.payload || { error: error.message };
  } finally {
    state.busyAction = "";
    if (shouldStartPolling) {
      startSubmissionPolling();
    } else {
      render();
    }
  }
}

async function handleMvrNowOrder(driverIndex) {
  const normalizedIndex = Number(driverIndex);
  state.mvrNow.orderingDriverIndex = normalizedIndex;
  state.errors = [];
  render();

  try {
    const payload = await requestJson("/api/mvrnow/order", {
      method: "POST",
      body: JSON.stringify({
        draft: state.draft,
        draftId: state.persistence.draftId,
        driverIndex: normalizedIndex
      })
    });
    const normalized = payload.normalized || payload.response || payload;
    state.mvrNow.results[normalizedIndex] = normalized;
    state.draft.drivers[normalizedIndex] = applyMvrNowCountsToDriver(
      state.draft.drivers[normalizedIndex],
      normalized.counts || {}
    );
    state.lastResponse = payload.response || normalized;
    state.previewDirty = true;
    syncPersistenceCollections(payload);
  } catch (error) {
    state.errors = error.payload?.errors || [error.payload?.error || error.message];
    state.lastResponse = error.payload || { error: error.message };
  } finally {
    state.mvrNow.orderingDriverIndex = null;
    render();
  }
}

async function handleBind() {
  const submissionNumber = state.submission.submissionNumber;
  if (!submissionNumber) {
    state.errors = ["Generate a quote before requesting bind."];
    render();
    return;
  }

  state.busyAction = "bind";
  let shouldStartPolling = false;
  render();

  try {
    const payload = await requestJson(`/api/coverwhale/bind/${encodeURIComponent(submissionNumber)}`, {
      method: "POST",
      body: JSON.stringify({
        draft: state.draft,
        draftId: state.persistence.draftId,
        submission: getSubmissionSnapshot()
      })
    });
    const response = payload.response || payload;
    state.lastResponse = response;
    state.errors = [];
    syncSubmissionFromResponse("bind", response);
    if (payload.submission?.lastCheckedAt) {
      state.submission.lastCheckedAt = payload.submission.lastCheckedAt;
    }
    syncPersistenceCollections(payload);
    shouldStartPolling = true;
  } catch (error) {
    state.errors = error.payload?.errors || [error.message];
    state.lastResponse = error.payload || { error: error.message };
  } finally {
    state.busyAction = "";
    if (shouldStartPolling) {
      startSubmissionPolling();
    } else {
      render();
    }
  }
}

document.addEventListener("input", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }

  const path = target.dataset.path;
  if (!path) {
    return;
  }

  if (target.dataset.flag === "true") {
    updateDraft(path, target.checked ? "Y" : "N");
  } else if (target.dataset.checkbox === "true") {
    updateDraft(path, target.checked);
  } else {
    updateDraft(path, target.value);
  }

  const driverMatch = path.match(/^drivers\.(\d+)\./);
  if (driverMatch && shouldClearMvrNowResult(path)) {
    const driverIndex = Number(driverMatch[1]);
    clearMvrNowResult(driverIndex);
    state.draft.drivers[driverIndex] = syncDriverMvrNowSelection(state.draft.drivers[driverIndex]);
  }

  if (path.startsWith("addresses.garage.")) {
    const garageField = path.replace("addresses.garage.", "");
    if (state.draft.addresses.sameMailingAsGarage) {
      state.draft.addresses.mailing[garageField] = target.value;
    }
    if (state.draft.addresses.sameShippingAsGarage) {
      state.draft.addresses.shipping[garageField] = target.value;
    }
  }
});

document.addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }

  if (target.dataset.checkbox === "true") {
    const path = target.dataset.path;
    if (path === "addresses.sameMailingAsGarage" && target.checked) {
      state.draft.addresses.mailing = structuredClone(state.draft.addresses.garage);
      render();
    } else if (path === "addresses.sameShippingAsGarage" && target.checked) {
      state.draft.addresses.shipping = structuredClone(state.draft.addresses.garage);
      render();
    } else if (path?.startsWith("addresses.same")) {
      render();
    }
  }
});

document.addEventListener("click", async (event) => {
  const rawTarget = event.target;
  if (!(rawTarget instanceof Element)) {
    return;
  }

  const target = rawTarget.closest("[data-action]");
  if (!(target instanceof HTMLElement)) {
    return;
  }

  const action = target.dataset.action;
  if (!action) {
    return;
  }

  event.preventDefault();

  if (action === "lookup-fmcsa") {
    await handleLookup();
    return;
  }

  if (action === "install-app") {
    await handleInstallApp();
    return;
  }

  if (action === "save-draft") {
    await handleSaveDraft();
    return;
  }

  if (action === "new-draft") {
    await handleNewDraft();
    return;
  }

  if (action === "load-draft") {
    await handleLoadDraft(target.dataset.id);
    return;
  }

  if (action === "submission-status") {
    await refreshSubmissionStatus({ quiet: false, continuePolling: state.submission.polling });
    return;
  }

  if (action === "reload-mvrnow") {
    await loadMvrNowMetadata({ quiet: false, forceRefresh: true });
    return;
  }

  if (action === "start-polling") {
    startSubmissionPolling();
    return;
  }

  if (action === "stop-polling") {
    stopSubmissionPolling();
    return;
  }

  if (action === "bind") {
    await handleBind();
    return;
  }

  if (action === "order-mvrnow") {
    await handleMvrNowOrder(target.dataset.index);
    return;
  }

  if (action === "add-item") {
    state.draft[target.dataset.array].push(itemFactories[target.dataset.array]());
    state.previewDirty = true;
    if (target.dataset.array === "drivers") {
      state.mvrNow.results = {};
    }
    render();
    return;
  }

  if (action === "remove-item") {
    const arrayName = target.dataset.array;
    const index = Number(target.dataset.index);
    state.draft[arrayName].splice(index, 1);
    state.previewDirty = true;
    if (arrayName === "drivers") {
      state.mvrNow.results = {};
    }
    render();
    return;
  }

  if (action === "preview" || action === "quote" || action === "indication") {
    await runCoverWhaleAction(action);
  }
});

bootstrap().catch((error) => {
  app.innerHTML = `
    ${renderTopbar()}
    <section class="hero">
      <article class="hero-card hero-primary">
        <div class="eyebrow">Error</div>
        <h1>The intake app could not start.</h1>
        <p>${escapeHtml(error.message)}</p>
      </article>
    </section>
  `;
});

window.addEventListener("beforeunload", () => {
  stopSubmissionPolling({ shouldRender: false });
});

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  state.appShell.installPrompt = event;
  render();
});

window.addEventListener("appinstalled", () => {
  state.appShell.installed = true;
  state.appShell.installPrompt = null;
  render();
});

registerShellServiceWorker();
