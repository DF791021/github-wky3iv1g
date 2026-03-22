import test from "node:test";
import assert from "node:assert/strict";

import { FmcsaClient, mergeCarrierProfiles, normalizeFmcsaCarrier } from "../src/lib/fmcsa-client.js";

test("normalizeFmcsaCarrier handles the public FMCSA carrier payload", () => {
  const carrier = normalizeFmcsaCarrier({
    content: {
      carrier: {
        dotNumber: 1981247,
        legalName: "J M T EXPRESS TRANSPORT LLC",
        dbaName: null,
        phyStreet: "375 CHESTNUT AVE",
        phyCity: "S HACKENSACK",
        phyState: "NJ",
        phyZipcode: "07606",
        carrierOperation: {
          carrierOperationDesc: "Intrastate Non-Hazmat"
        }
      }
    }
  });

  assert.equal(carrier.dotNumber, "1981247");
  assert.equal(carrier.legalName, "J M T EXPRESS TRANSPORT LLC");
  assert.equal(carrier.address.street, "375 CHESTNUT AVE");
  assert.equal(carrier.address.zip, "07606");
  assert.equal(carrier.usdotStatus, "Intrastate Non-Hazmat");
});

test("normalizeFmcsaCarrier trims CoverWhale session fields and maps mailing details", () => {
  const carrier = normalizeFmcsaCarrier({
    dot_number: 1981247,
    legal_name: "J M T EXPRESS TRANSPORT LLC",
    dba_name: "",
    phy_street: "375 CHESTNUT AVE",
    phy_city: "S HACKENSACK",
    phy_state: "NJ",
    phy_zip: "07606",
    mailing_street: "22 MAIL ST",
    mailing_city: "NEWARK",
    mailing_state: "NJ",
    mailing_zip: "07102",
    mailing_county: "ESSEX",
    telephone: "2012863063    ",
    email_address: "JORGEMEJIAT@HOTMAIL.COM",
    years_in_business: 16,
    nbr_power_unit: 1,
    num_trailers: 1,
    carrier_operation: "A                                                                                                                                                                                                                                                              "
  });

  assert.equal(carrier.dotNumber, "1981247");
  assert.equal(carrier.phone, "2012863063");
  assert.equal(carrier.email, "JORGEMEJIAT@HOTMAIL.COM");
  assert.equal(carrier.mailingAddress.street, "22 MAIL ST");
  assert.equal(carrier.yearsInBusiness, "16");
  assert.equal(carrier.powerUnits, "1");
  assert.equal(carrier.trailerCount, "1");
  assert.equal(carrier.usdotStatus, "A");
});

test("mergeCarrierProfiles enriches sparse FMCSA data with CoverWhale session values", () => {
  const merged = mergeCarrierProfiles(
    normalizeFmcsaCarrier({
      content: {
        carrier: {
          dotNumber: 1981247,
          legalName: "J M T EXPRESS TRANSPORT LLC",
          phyStreet: "375 CHESTNUT AVE",
          phyCity: "S HACKENSACK",
          phyState: "NJ",
          phyZipcode: "07606"
        }
      }
    }),
    normalizeFmcsaCarrier({
      dot_number: 1981247,
      legal_name: "J M T EXPRESS TRANSPORT LLC",
      mailing_street: "22 MAIL ST",
      mailing_city: "NEWARK",
      mailing_state: "NJ",
      mailing_zip: "07102",
      mailing_county: "ESSEX",
      telephone: "2012863063    ",
      email_address: "JORGEMEJIAT@HOTMAIL.COM",
      years_in_business: 16,
      nbr_power_unit: 1,
      num_trailers: 1
    })
  );

  assert.equal(merged.legalName, "J M T EXPRESS TRANSPORT LLC");
  assert.equal(merged.phone, "2012863063");
  assert.equal(merged.email, "JORGEMEJIAT@HOTMAIL.COM");
  assert.equal(merged.mailingAddress.street, "22 MAIL ST");
  assert.equal(merged.address.street, "375 CHESTNUT AVE");
  assert.equal(merged.yearsInBusiness, "16");
});

test("FmcsaClient caches carrier lookups and avoids redundant fetch calls", async () => {
  let fetchCount = 0;
  const payload = { content: { carrier: { dotNumber: 1981247, legalName: "CACHED CARRIER LLC" } } };

  const client = new FmcsaClient(
    { webKey: "test-key", lookupUrlTemplate: "https://fmcsa.example.com/{dotNumber}?webKey={webKey}" },
    {
      fetchImpl: async () => {
        fetchCount++;
        return {
          ok: true,
          json: async () => payload
        };
      }
    }
  );

  const first = await client.lookupCarrier("1981247");
  const second = await client.lookupCarrier("1981247");

  assert.equal(fetchCount, 1);
  assert.equal(first.carrier.legalName, "CACHED CARRIER LLC");
  assert.equal(second.carrier.legalName, "CACHED CARRIER LLC");
});

test("FmcsaClient re-fetches after cache entry expires", async () => {
  let fetchCount = 0;
  const payload = { content: { carrier: { dotNumber: 9999999, legalName: "EXPIRY TEST LLC" } } };

  const client = new FmcsaClient(
    {
      webKey: "test-key",
      lookupUrlTemplate: "https://fmcsa.example.com/{dotNumber}?webKey={webKey}",
      cacheTtlMs: 1
    },
    {
      fetchImpl: async () => {
        fetchCount++;
        return {
          ok: true,
          json: async () => payload
        };
      }
    }
  );

  await client.lookupCarrier("9999999");
  // Wait longer than the 1ms TTL to ensure the cache entry has expired before the second lookup.
  await new Promise((resolve) => setTimeout(resolve, 5));
  await client.lookupCarrier("9999999");

  assert.equal(fetchCount, 2);
});

test("FmcsaClient passes AbortSignal to fetch for timeout enforcement", async () => {
  let capturedOptions = null;
  const payload = { content: { carrier: { dotNumber: 1234567, legalName: "TIMEOUT TEST LLC" } } };

  const client = new FmcsaClient(
    {
      webKey: "test-key",
      lookupUrlTemplate: "https://fmcsa.example.com/{dotNumber}?webKey={webKey}",
      requestTimeoutMs: 5000
    },
    {
      fetchImpl: async (url, options) => {
        capturedOptions = options;
        return {
          ok: true,
          json: async () => payload
        };
      }
    }
  );

  await client.lookupCarrier("1234567");

  assert.ok(capturedOptions?.signal instanceof AbortSignal);
});
