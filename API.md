# GreenLite Risk Desk — API Reference

All endpoints are served from the same origin as the frontend (`http://localhost:3000` by default).
Responses are `application/json`. Requests that include a body should send `Content-Type: application/json`.

---

## Health

### `GET /api/health`

Returns the operational status of each backing service.

**Response**
```json
{
  "ok": true,
  "services": {
    "fmcsa": "sample",
    "coverWhale": "sample",
    "mvrNow": "sample"
  },
  "storage": {
    "mode": "file",
    "label": "Local file"
  }
}
```

`services.*` is either `"sample"` (mock mode) or `"live"` (real credentials configured).

---

## Options

### `GET /api/options`

Returns the full set of UI option lists used to populate dropdowns (vehicle classes, body types, coverages, commodities, entity types, etc.).

---

## Drafts

A **draft** holds the in-progress intake form data.  A **workspace payload** returned by most draft endpoints includes the draft, recent-drafts list, and recent-activity list.

### `GET /api/draft`

Returns a blank workspace with an empty draft and no `draftId`.

**Response**
```json
{
  "draft": { "lookup": { "dotNumber": "" }, "business": { ... }, "vehicles": [], ... },
  "draftId": "",
  "submission": null,
  "agency": { ... },
  "services": { ... },
  "storage": { ... },
  "recentDrafts": [],
  "recentActivity": []
}
```

---

### `GET /api/drafts`

Returns the most recent saved drafts and activity entries.

**Query parameters**

| Name    | Type   | Default | Description                      |
|---------|--------|---------|----------------------------------|
| `limit` | number | `8`     | Maximum number of records to return |

**Response**
```json
{
  "drafts": [
    { "id": "...", "title": "J M T EXPRESS TRANSPORT LLC", "savedAt": "2026-03-12T18:00:00Z", "submissionNumber": "238160111195", "status": "Quoted" }
  ],
  "recentActivity": [ ... ],
  "storage": { "mode": "file", "label": "Local file" }
}
```

---

### `GET /api/drafts/:draftId`

Returns a saved draft by ID, including its submission snapshot and activity trail.

**Response** — same shape as `GET /api/draft` but populated with saved data.

---

### `POST /api/drafts`

Saves (creates or updates) a draft.

**Request body**
```json
{
  "draftId": "",
  "draft": { ... },
  "submission": { "submissionNumber": "...", "status": "...", "lastAction": "..." }
}
```

`draftId` may be omitted or empty to create a new draft.

**Response**
```json
{
  "draftId": "abc123",
  "summary": { "title": "J M T EXPRESS TRANSPORT LLC", "submissionNumber": "238160111195", "status": "Quoted" },
  "recentDrafts": [ ... ],
  "recentActivity": [ ... ],
  "storage": { ... }
}
```

---

## FMCSA Carrier Lookup

### `GET /api/fmcsa/:dotNumber`

Looks up a carrier by DOT number. When live FMCSA and CoverWhale App credentials are configured, the result is enriched with portal data (phone, email, fleet counts, mailing address).  Falls back to sample data when credentials are not configured.

**Query parameters**

| Name      | Type   | Description                                                   |
|-----------|--------|---------------------------------------------------------------|
| `draftId` | string | If provided, auto-saves the prefilled draft and records the lookup in the activity trail |

**Response**
```json
{
  "lookup": {
    "source": "sample",
    "carrier": {
      "dotNumber": "1981247",
      "legalName": "J M T EXPRESS TRANSPORT LLC",
      "dbaName": "J M T EXPRESS TRANSPORT LLC",
      "ownerName": "JORGE W MEJIA",
      "phone": "2012863063",
      "email": "jorgemejiat@hotmail.com",
      "mcNumber": "",
      "usdotStatus": "ACTIVE",
      "yearsInBusiness": "16",
      "powerUnits": "1",
      "trailerCount": "1",
      "address": { "street": "375 CHESTNUT AVE", "city": "S HACKENSACK", "state": "NJ", "zip": "07606-1533", "county": "BERGEN", "country": "US" },
      "mailingAddress": { ... }
    }
  },
  "draft": { ... },
  "draftId": "...",
  "submission": null,
  "agency": { ... },
  "services": { ... },
  "storage": { ... },
  "recentDrafts": [ ... ],
  "recentActivity": [ ... ]
}
```

---

## CoverWhale

### `POST /api/coverwhale/preview`

Validates the draft and returns the CoverWhale quote payload without submitting it. Useful for debugging.

**Request body**
```json
{ "draft": { ... } }
```

**Response**
```json
{ "mode": "local", "payload": { ... } }
```

---

### `POST /api/coverwhale/indication`

Requests an indication (preliminary pricing) from CoverWhale.

**Request body**
```json
{
  "draft": { ... },
  "draftId": "",
  "submission": {}
}
```

**Response**
```json
{
  "mode": "sample",
  "request": { ... },
  "response": {
    "status": "Indicated",
    "submission_number": "238160111195",
    "coverages": {
      "al": { "totalCost": 25200, "limit": 1000000, "premium": 22950, "deductible": 0 },
      "mtc": { "totalCost": 2980, "limit": 100000, "premium": 2700, "deductible": "2500" }
    },
    "submission_messages": "..."
  },
  "submission": {
    "submissionNumber": "238160111195",
    "status": "Indicated",
    "pendingStatus": "",
    "quotePdf": "",
    "lastAction": "indication",
    "lastCheckedAt": "2026-03-12T18:00:00Z"
  },
  "recentDrafts": [ ... ],
  "recentActivity": [ ... ]
}
```

---

### `POST /api/coverwhale/quote`

Requests a full quote from CoverWhale.

**Request body** — same shape as `/api/coverwhale/indication`.

**Response** — same shape as indication, with `lastAction: "quote"` and a `quotePdf` URL when quoted.

---

### `GET /api/coverwhale/submission/:submissionNumber`

Polls the current status of a CoverWhale submission.

**Query parameters**

| Name      | Type   | Description                                                       |
|-----------|--------|-------------------------------------------------------------------|
| `draftId` | string | If provided, updates the saved draft and records the status check |

**Response**
```json
{
  "mode": "sample",
  "response": {
    "status": "Quoted",
    "submission_number": "238160111195",
    "last_updated": "2026-03-12T18:00:00Z",
    "submission_messages": "..."
  },
  "submission": { "submissionNumber": "238160111195", "status": "Quoted", ... },
  "recentDrafts": [ ... ],
  "recentActivity": [ ... ]
}
```

---

### `POST /api/coverwhale/bind/:submissionNumber`

Binds (finalises) a quoted submission. Accepts `POST` or `PUT` — the verb is determined by the `COVERWHALE_BIND_METHOD` environment variable (default `PUT`).

**Request body**
```json
{
  "draft": { ... },
  "draftId": "",
  "submission": { "submissionNumber": "238160111195", "status": "Quoted" }
}
```

**Response**
```json
{
  "mode": "sample",
  "request": { "method": "PUT", "path": "/bind", "body": { ... } },
  "response": {
    "status": "bind requested",
    "submission_number": "238160111195",
    "submission_messages": "..."
  },
  "submission": { "submissionNumber": "238160111195", "status": "bind requested", "lastAction": "bind", ... },
  "recentDrafts": [ ... ],
  "recentActivity": [ ... ]
}
```

---

## MVRNow

### `GET /api/mvrnow/metadata`

Returns agency metadata and the list of available state report options. Cached in-process after the first fetch.

**Query parameters**

| Name      | Type    | Description                                         |
|-----------|---------|-----------------------------------------------------|
| `refresh` | boolean | `true` to force a fresh fetch even if cached        |

**Response**
```json
{
  "mode": "sample",
  "metadata": {
    "source": "sample",
    "agency": { "agencyName": "GreenLite Insurance Agency .LLC", "accountNumber": "113315", "userCode": "113315" },
    "employeeId": "12135",
    "defaultDppaCode": "6",
    "stateOptions": [
      {
        "id": "39",
        "label": "NEW JERSEY",
        "stateCode": "NJ",
        "serviceCharge": "33.50",
        "fieldRequirements": { "firstName": true, "lastName": true, "licenseNumber": true, "dateOfBirth": true, "gender": false },
        "processing": true
      }
    ]
  }
}
```

---

### `POST /api/mvrnow/order`

Orders an MVR report for a single driver.

**Request body**
```json
{
  "draft": { ... },
  "draftId": "",
  "driverIndex": 0
}
```

`driverIndex` is the zero-based position of the driver in `draft.drivers`.

**Response**
```json
{
  "mode": "sample",
  "request": { "driverIndex": 0 },
  "metadata": { ... },
  "response": {
    "status": "completed",
    "request_id": "mvr-sample-001",
    "report_url": "https://mvrnow.com/Content/Images/SAMPLE_MVR_REPORT.pdf",
    "summary": { "accidents": 0, "violations": 1, "suspensions": 0, "majorViolations": 0 },
    "message": "..."
  },
  "normalized": { "status": "completed", "requestId": "mvr-sample-001", "reportUrl": "...", "summary": { ... } },
  "recentDrafts": [ ... ],
  "recentActivity": [ ... ]
}
```

---

## Draft shape

The `draft` object used in all request bodies follows this top-level structure:

```json
{
  "lookup": { "dotNumber": "1981247" },
  "business": {
    "legalName": "",
    "entityType": "",
    "dbaName": "",
    "ownerName": "",
    "email": "",
    "phone": "",
    "yearsInBusiness": "",
    "powerUnits": "",
    "trailerCount": "",
    "address": { "street": "", "city": "", "state": "", "zip": "", "county": "", "country": "US" },
    "mailingAddress": { "street": "", "city": "", "state": "", "zip": "", "county": "", "country": "US" }
  },
  "policy": {
    "effectiveDate": "",
    "expirationDate": "",
    "requestedCoverages": [],
    "annualMileage": ""
  },
  "vehicles": [],
  "trailers": [],
  "drivers": [],
  "commodities": [{ "commodityKey": "general_merchandise", "commodityPercentage": "100" }],
  "terminals": [],
  "losses": [],
  "additionalInsureds": []
}
```

---

## Error responses

All errors follow this shape:

```json
{ "error": "Human-readable message." }
```

Validation errors (HTTP 422) include an additional `errors` array:

```json
{
  "error": "Validation failed.",
  "errors": [
    { "field": "vehicles[0].vin", "message": "VIN is required." }
  ]
}
```

| Status | Meaning                              |
|--------|--------------------------------------|
| 400    | Malformed JSON in request body       |
| 403    | Path traversal blocked               |
| 404    | Draft or static file not found       |
| 422    | Validation failed                    |
| 500    | Unexpected server error              |
