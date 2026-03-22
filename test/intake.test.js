import test from "node:test";
import assert from "node:assert/strict";

import { buildBindPayload, buildQuotePayload, createEmptyDraft, hydrateDraftFromCarrier } from "../src/lib/intake.js";
import { shouldServeSpaFallback } from "../src/lib/http-helpers.js";
import { sampleCarrierLookup } from "../src/lib/sample-data.js";
import { validateIntakeDraft } from "../src/lib/validation.js";

function buildValidDraft() {
  const draft = hydrateDraftFromCarrier(createEmptyDraft(), sampleCarrierLookup.carrier);
  draft.coverage.effectiveDate = "2026-04-15";
  draft.business.contactFirstName = "Duncan";
  draft.business.contactLastName = "Furrh";
  draft.business.yearsInBusiness = "5";
  draft.business.contactEmail = "duncan@example.com";
  draft.business.email = "insured@example.com";
  draft.radius.annualMileage = "26169";
  draft.vehicles[0] = {
    ...draft.vehicles[0],
    vin: "1FVACXDT0FHGF8486",
    year: "2015",
    make: "FREIGHTLINER",
    model: "M2",
    value: "52000"
  };
  draft.drivers[0] = {
    ...draft.drivers[0],
    firstName: "JORGE",
    lastName: "MEJIA",
    licenseState: "NJ",
    licenseNumber: "2357659",
    dateOfBirth: "1966-03-27",
    dateOfHire: "2023-03-10",
    yearsExperience: "14"
  };
  draft.terminals[0] = {
    terminalStreet: "375 CHESTNUT AVE",
    terminalCity: "S HACKENSACK",
    terminalState: "NJ",
    terminalZip: "07606-1533",
    terminalCounty: "BERGEN"
  };
  return draft;
}

test("hydrateDraftFromCarrier prefills legal name and address", () => {
  const hydrated = hydrateDraftFromCarrier(createEmptyDraft(), sampleCarrierLookup.carrier);
  assert.equal(hydrated.lookup.dotNumber, "1981247");
  assert.equal(hydrated.business.legalName, "J M T EXPRESS TRANSPORT LLC");
  assert.equal(hydrated.business.entityType, "llc");
  assert.equal(hydrated.business.yearsInBusiness, "16");
  assert.equal(hydrated.addresses.garage.city, "S HACKENSACK");
  assert.equal(hydrated.limits.nbrOfTrucks, "1");
  assert.equal(hydrated.limits.nbrOfTrailers, "1");
});

test("hydrateDraftFromCarrier preserves distinct mailing addresses", () => {
  const hydrated = hydrateDraftFromCarrier(createEmptyDraft(), {
    ...sampleCarrierLookup.carrier,
    mailingAddress: {
      street: "22 MAIL ST",
      city: "NEWARK",
      state: "NJ",
      zip: "07102",
      county: "ESSEX",
      country: "US"
    }
  });

  assert.equal(hydrated.addresses.sameMailingAsGarage, false);
  assert.equal(hydrated.addresses.mailing.street, "22 MAIL ST");
  assert.equal(hydrated.addresses.garage.street, "375 CHESTNUT AVE");
});

test("hydrateDraftFromCarrier preserves existing manual fields when re-running lookup", () => {
  const draft = createEmptyDraft();
  draft.business.legalName = "Existing Legal Name";
  draft.business.contactPhone = "9034079474";
  draft.business.contactEmail = "underwriter@example.com";
  draft.coverage.effectiveDate = "2026-04-15";
  draft.radius.annualMileage = "26169";

  const hydrated = hydrateDraftFromCarrier(draft, sampleCarrierLookup.carrier);

  assert.equal(hydrated.business.legalName, "Existing Legal Name");
  assert.equal(hydrated.business.contactPhone, "9034079474");
  assert.equal(hydrated.business.contactEmail, "underwriter@example.com");
  assert.equal(hydrated.coverage.effectiveDate, "2026-04-15");
  assert.equal(hydrated.radius.annualMileage, "26169");
  assert.equal(hydrated.lookup.dotNumber, "1981247");
});

test("buildQuotePayload converts ISO dates into CoverWhale format", () => {
  const draft = buildValidDraft();
  draft.business.entityType = "llc";
  draft.additionalInsureds.push({
    Name: "Mike Smith",
    Street: "Street",
    City: "City",
    State: "CA",
    Zip: "90201"
  });
  const payload = buildQuotePayload(draft, {
    FirstName: "Agent",
    LastName: "User",
    Phone: "5555555555",
    Email: "agent@example.com",
    AgencyName: "Agency",
    Street: "1 Main",
    City: "Dallas",
    State: "TX",
    Zip: "75001"
  });

  assert.equal(payload.coverage.effectiveDate, "04/15/2026");
  assert.equal(payload.insuredInformation.entityType, "llc");
  assert.equal(payload.drivers[0].dateOfBirth, "03/27/1966");
  assert.equal(payload.mailingAddress.mailingStreet, payload.garageAddress.garageStreet);
  assert.equal(payload.additionalInsured[0].Name, "Mike Smith");
});

test("buildBindPayload uses the agency email for retailAgentEmail", () => {
  const draft = buildValidDraft();
  const payload = buildBindPayload(draft, {
    Email: "agent@example.com"
  });

  assert.equal(payload.bindingMethod.retailAgentEmail, "agent@example.com");
  assert.equal(payload.bindingMethod.insuredEmail, "insured@example.com");
});

test("validateIntakeDraft catches duplicate VINs and commodity totals", () => {
  const draft = buildValidDraft();
  draft.vehicles.push({
    ...draft.vehicles[0],
    make: "KENWORTH"
  });
  draft.commodities[0].commodityPercentage = "70";

  const errors = validateIntakeDraft(draft);
  assert.ok(errors.includes("Vehicle VINs must be unique."));
  assert.ok(errors.includes("Commodity percentages must total 100."));
});

test("validateIntakeDraft requires annual mileage", () => {
  const draft = buildValidDraft();
  draft.radius.annualMileage = "";

  const errors = validateIntakeDraft(draft);
  assert.ok(errors.includes("Annual mileage is required."));
});

test("validateIntakeDraft returns a clean validation error when draft payload is missing", () => {
  assert.deepEqual(validateIntakeDraft(), ["Draft payload is required."]);
});

test("validateIntakeDraft handles malformed draft shapes without throwing", () => {
  const errors = validateIntakeDraft({});

  assert.ok(errors.includes("DOT number is required before you request a quote."));
  assert.ok(errors.includes("Legal business name is required."));
  assert.ok(errors.includes("At least one vehicle is required."));
});

test("shouldServeSpaFallback only falls back for navigation-style paths", () => {
  assert.equal(shouldServeSpaFallback("/transportation", { code: "ENOENT" }), true);
  assert.equal(shouldServeSpaFallback("/app.js", { code: "ENOENT" }), false);
  assert.equal(shouldServeSpaFallback("/styles.css", { code: "EACCES" }), false);
});
