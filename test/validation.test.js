import test from "node:test";
import assert from "node:assert/strict";

import { validateIntakeDraft } from "../src/lib/validation.js";

function buildMinimalValidDraft() {
  return {
    lookup: { dotNumber: "1234567" },
    business: { legalName: "ACME Freight LLC" },
    coverage: {
      effectiveDate: "2026-04-15",
      requestAl: "Y"
    },
    radius: { annualMileage: "50000" },
    addresses: {
      garage: { street: "1 Main St", city: "Dallas", state: "TX", zip: "75001" }
    },
    vehicles: [
      { vin: "1FVACXDT0FHGF8486", year: "2015", make: "FREIGHTLINER", model: "M2", classKey: "6", bodyTypeKey: "tractor" }
    ],
    drivers: [
      { firstName: "Jane", lastName: "Doe", licenseState: "TX", licenseNumber: "123456", dateOfBirth: "1980-01-15", dateOfHire: "2020-06-01" }
    ],
    commodities: [{ commodityKey: "general_freight", commodityPercentage: "100" }]
  };
}

test("validateIntakeDraft returns no errors for a valid draft", () => {
  const errors = validateIntakeDraft(buildMinimalValidDraft());
  assert.deepEqual(errors, []);
});

test("validateIntakeDraft requires DOT number", () => {
  const draft = buildMinimalValidDraft();
  draft.lookup.dotNumber = "";
  const errors = validateIntakeDraft(draft);
  assert.ok(errors.includes("DOT number is required before you request a quote."));
});

test("validateIntakeDraft requires legal business name", () => {
  const draft = buildMinimalValidDraft();
  draft.business.legalName = "";
  const errors = validateIntakeDraft(draft);
  assert.ok(errors.includes("Legal business name is required."));
});

test("validateIntakeDraft requires effective date", () => {
  const draft = buildMinimalValidDraft();
  draft.coverage.effectiveDate = "";
  const errors = validateIntakeDraft(draft);
  assert.ok(errors.includes("Effective date is required."));
});

test("validateIntakeDraft requires at least one requested coverage", () => {
  const draft = buildMinimalValidDraft();
  draft.coverage.requestAl = "N";
  const errors = validateIntakeDraft(draft);
  assert.ok(errors.includes("At least one coverage must be requested."));
});

test("validateIntakeDraft accepts any single coverage type", () => {
  const coverageFields = ["requestAl", "requestApd", "requestMtc", "requestTgl", "requestNtl"];
  for (const field of coverageFields) {
    const draft = buildMinimalValidDraft();
    draft.coverage.requestAl = undefined;
    draft.coverage[field] = "Y";
    const errors = validateIntakeDraft(draft);
    assert.ok(!errors.includes("At least one coverage must be requested."), `Expected no coverage error when ${field} is Y`);
  }
});

test("validateIntakeDraft requires complete garage address", () => {
  const requiredFields = ["street", "city", "state", "zip"];
  for (const field of requiredFields) {
    const draft = buildMinimalValidDraft();
    draft.addresses.garage[field] = "";
    const errors = validateIntakeDraft(draft);
    assert.ok(
      errors.includes("Garage address must include street, city, state, and ZIP."),
      `Expected garage address error when ${field} is missing`
    );
  }
});

test("validateIntakeDraft requires at least one vehicle", () => {
  const draft = buildMinimalValidDraft();
  draft.vehicles = [];
  const errors = validateIntakeDraft(draft);
  assert.ok(errors.includes("At least one vehicle is required."));
});

test("validateIntakeDraft flags missing required vehicle fields", () => {
  const requiredFields = ["vin", "year", "make", "model", "classKey", "bodyTypeKey"];
  for (const field of requiredFields) {
    const draft = buildMinimalValidDraft();
    draft.vehicles[0] = { ...draft.vehicles[0], [field]: "" };
    const errors = validateIntakeDraft(draft);
    assert.ok(
      errors.includes("Vehicle 1 is missing one or more required fields."),
      `Expected vehicle field error when ${field} is missing`
    );
  }
});

test("validateIntakeDraft requires at least one driver", () => {
  const draft = buildMinimalValidDraft();
  draft.drivers = [];
  const errors = validateIntakeDraft(draft);
  assert.ok(errors.includes("At least one driver is required."));
});

test("validateIntakeDraft flags missing required driver fields", () => {
  const requiredFields = ["firstName", "lastName", "licenseState", "licenseNumber", "dateOfBirth", "dateOfHire"];
  for (const field of requiredFields) {
    const draft = buildMinimalValidDraft();
    draft.drivers[0] = { ...draft.drivers[0], [field]: "" };
    const errors = validateIntakeDraft(draft);
    assert.ok(
      errors.includes("Driver 1 is missing one or more required fields."),
      `Expected driver field error when ${field} is missing`
    );
  }
});

test("validateIntakeDraft requires at least one commodity", () => {
  const draft = buildMinimalValidDraft();
  draft.commodities = [];
  const errors = validateIntakeDraft(draft);
  assert.ok(errors.includes("At least one commodity is required."));
});

test("validateIntakeDraft requires annual mileage greater than zero", () => {
  const draft = buildMinimalValidDraft();
  draft.radius.annualMileage = "0";
  const errors = validateIntakeDraft(draft);
  assert.ok(errors.includes("Annual mileage is required."));
});

test("validateIntakeDraft can surface multiple errors simultaneously", () => {
  const draft = buildMinimalValidDraft();
  draft.lookup.dotNumber = "";
  draft.business.legalName = "";
  draft.vehicles = [];
  draft.drivers = [];
  const errors = validateIntakeDraft(draft);
  assert.ok(errors.length >= 4);
  assert.ok(errors.includes("DOT number is required before you request a quote."));
  assert.ok(errors.includes("Legal business name is required."));
  assert.ok(errors.includes("At least one vehicle is required."));
  assert.ok(errors.includes("At least one driver is required."));
});
