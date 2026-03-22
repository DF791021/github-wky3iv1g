import { sampleCarrierLookup } from "./sample-data.js";

const DEFAULT_REQUEST_TIMEOUT_MS = 10_000;
const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000;

function getNestedValue(value, path) {
  let current = value;
  for (const part of path) {
    if (current == null) {
      return undefined;
    }

    current = current[part];
  }

  return current;
}

function normalizeScalar(value) {
  if (typeof value === "string") {
    return value.trim();
  }

  return value;
}

function pickFirst(source, candidates) {
  for (const candidate of candidates) {
    const path = Array.isArray(candidate) ? candidate : [candidate];
    const value = normalizeScalar(getNestedValue(source, path));
    if (value !== undefined && value !== null && value !== "") {
      return value;
    }
  }

  return "";
}

function stringify(value) {
  if (value === undefined || value === null || value === "") {
    return "";
  }

  return String(value);
}

function normalizeAddress(source, fieldNames) {
  return {
    street: pickFirst(source, fieldNames.street),
    city: pickFirst(source, fieldNames.city),
    state: pickFirst(source, fieldNames.state),
    zip: pickFirst(source, fieldNames.zip),
    county: pickFirst(source, fieldNames.county),
    country: pickFirst(source, fieldNames.country) || "US"
  };
}

function resolveCarrier(rawPayload) {
  const content = rawPayload?.content;
  const firstRecord = Array.isArray(content) ? content[0] : content;
  return firstRecord?.carrier ?? firstRecord ?? rawPayload?.carrier ?? rawPayload;
}

function normalizeStatus(carrier) {
  return pickFirst(carrier, [
    "status",
    "operatingStatus",
    "entityType",
    ["carrierOperation", "carrierOperationDesc"],
    "carrier_operation"
  ]);
}

export function normalizeFmcsaCarrier(rawPayload) {
  const carrier = resolveCarrier(rawPayload);

  const address = normalizeAddress(carrier, {
    street: ["phyStreet", "phy_street", "street", ["address", "street"]],
    city: ["phyCity", "phy_city", "city", ["address", "city"]],
    state: ["phyState", "phy_state", "state", ["address", "state"]],
    zip: ["phyZipcode", "phy_zipcode", "phy_zip", "zip", ["address", "zip"]],
    county: ["phyCounty", "phy_county", "county", ["address", "county"]],
    country: ["phyCountry", "phy_country", "country", ["address", "country"]]
  });

  const mailingAddress = normalizeAddress(carrier, {
    street: ["mailStreet", "mail_street", "mailingStreet", "mailing_street", ["mailingAddress", "street"], "street"],
    city: ["mailCity", "mail_city", "mailingCity", "mailing_city", ["mailingAddress", "city"], "city"],
    state: ["mailState", "mail_state", "mailingState", "mailing_state", ["mailingAddress", "state"], "state"],
    zip: ["mailZipcode", "mail_zipcode", "mailingZip", "mailing_zip", ["mailingAddress", "zip"], "zip"],
    county: ["mailCounty", "mail_county", "mailingCounty", "mailing_county", ["mailingAddress", "county"], "county"],
    country: ["mailCountry", "mail_country", "mailingCountry", "mailing_country", ["mailingAddress", "country"], "country"]
  });

  return {
    dotNumber: stringify(pickFirst(carrier, ["dotNumber", "dot_number", "usdotNumber", "usdot", "dot"])),
    legalName: pickFirst(carrier, ["legalName", "legal_name", "carrierName", "name"]),
    dbaName: pickFirst(carrier, ["dbaName", "dba_name", "doingBusinessAs"]),
    ownerName: pickFirst(carrier, ["ownerName", "owner_name", "principalName"]),
    phone: pickFirst(carrier, ["telephone", "phone", "phoneNumber"]),
    email: pickFirst(carrier, ["email", "emailAddress", "email_address"]),
    mcNumber: stringify(pickFirst(carrier, ["mcNumber", "mc_number", "mc"])),
    usdotStatus: normalizeStatus(carrier),
    address,
    mailingAddress: mailingAddress.street ? mailingAddress : address,
    yearsInBusiness: stringify(pickFirst(carrier, ["yearsInBusiness", "years_in_business"])),
    powerUnits: stringify(pickFirst(carrier, ["totalPowerUnits", "nbr_power_unit", "powerUnits"])),
    trailerCount: stringify(pickFirst(carrier, ["num_trailers", "trailerCount"]))
  };
}

function hasValue(value) {
  if (value === undefined || value === null) {
    return false;
  }

  if (typeof value === "string") {
    return value.trim() !== "";
  }

  return true;
}

function mergeAddress(baseAddress = {}, enrichmentAddress = {}, { preferEnrichment = false } = {}) {
  const sources = preferEnrichment ? [enrichmentAddress, baseAddress] : [baseAddress, enrichmentAddress];

  return {
    street: pickFirst({ sources }, [["sources", 0, "street"], ["sources", 1, "street"]]),
    city: pickFirst({ sources }, [["sources", 0, "city"], ["sources", 1, "city"]]),
    state: pickFirst({ sources }, [["sources", 0, "state"], ["sources", 1, "state"]]),
    zip: pickFirst({ sources }, [["sources", 0, "zip"], ["sources", 1, "zip"]]),
    county: pickFirst({ sources }, [["sources", 0, "county"], ["sources", 1, "county"]]),
    country: pickFirst({ sources }, [["sources", 0, "country"], ["sources", 1, "country"]]) || "US"
  };
}

function addressesMatch(left = {}, right = {}) {
  return ["street", "city", "state", "zip", "county", "country"].every(
    (field) => normalizeScalar(left[field] || "") === normalizeScalar(right[field] || "")
  );
}

export function mergeCarrierProfiles(primaryCarrier, enrichmentCarrier) {
  if (!enrichmentCarrier) {
    return primaryCarrier;
  }

  const prefersEnrichmentMailing =
    !hasValue(primaryCarrier?.mailingAddress?.street) ||
    addressesMatch(primaryCarrier?.mailingAddress, primaryCarrier?.address);

  return {
    dotNumber: primaryCarrier?.dotNumber || enrichmentCarrier.dotNumber || "",
    legalName: primaryCarrier?.legalName || enrichmentCarrier.legalName || "",
    dbaName:
      primaryCarrier?.dbaName ||
      enrichmentCarrier.dbaName ||
      primaryCarrier?.legalName ||
      enrichmentCarrier.legalName ||
      "",
    ownerName: primaryCarrier?.ownerName || enrichmentCarrier.ownerName || "",
    phone: primaryCarrier?.phone || enrichmentCarrier.phone || "",
    email: primaryCarrier?.email || enrichmentCarrier.email || "",
    mcNumber: primaryCarrier?.mcNumber || enrichmentCarrier.mcNumber || "",
    usdotStatus: primaryCarrier?.usdotStatus || enrichmentCarrier.usdotStatus || "",
    address: mergeAddress(primaryCarrier?.address, enrichmentCarrier.address),
    mailingAddress: mergeAddress(primaryCarrier?.mailingAddress, enrichmentCarrier.mailingAddress, {
      preferEnrichment: prefersEnrichmentMailing
    }),
    yearsInBusiness: primaryCarrier?.yearsInBusiness || enrichmentCarrier.yearsInBusiness || "",
    powerUnits: primaryCarrier?.powerUnits || enrichmentCarrier.powerUnits || "",
    trailerCount: primaryCarrier?.trailerCount || enrichmentCarrier.trailerCount || ""
  };
}

function buildLookupUrl(template, dotNumber, webKey) {
  return template
    .replace("{dotNumber}", encodeURIComponent(String(dotNumber)))
    .replace("{webKey}", encodeURIComponent(String(webKey)));
}

export class FmcsaClient {
  constructor(config, { fetchImpl = globalThis.fetch } = {}) {
    this.config = config;
    this.fetchImpl = fetchImpl;
    this.carrierCache = new Map();
  }

  async lookupCarrier(dotNumber) {
    if (!dotNumber) {
      const error = new Error("A DOT number is required for FMCSA lookup.");
      error.statusCode = 400;
      throw error;
    }

    if (this.config.useSampleResponses || !this.config.webKey) {
      return {
        ...sampleCarrierLookup,
        carrier: {
          ...sampleCarrierLookup.carrier,
          dotNumber: String(dotNumber)
        }
      };
    }

    const cacheKey = String(dotNumber).trim();
    const cached = this.carrierCache.get(cacheKey);
    const cacheTtlMs = Number(this.config.cacheTtlMs || DEFAULT_CACHE_TTL_MS);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.value;
    }

    const timeoutMs = Number(this.config.requestTimeoutMs || DEFAULT_REQUEST_TIMEOUT_MS);
    const response = await this.fetchImpl(buildLookupUrl(this.config.lookupUrlTemplate, dotNumber, this.config.webKey), {
      headers: {
        Accept: "application/json"
      },
      signal: AbortSignal.timeout(timeoutMs)
    });

    const payload = await response.json();
    if (!response.ok) {
      const error = new Error(payload?.error || payload?.message || "FMCSA lookup failed.");
      error.statusCode = response.status;
      error.payload = payload;
      throw error;
    }

    const result = {
      source: "live",
      carrier: normalizeFmcsaCarrier(payload),
      raw: payload
    };

    this.carrierCache.set(cacheKey, { value: result, expiresAt: Date.now() + cacheTtlMs });

    return result;
  }
}
