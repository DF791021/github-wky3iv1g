import fs from "node:fs";
import path from "node:path";

let cachedConfig;

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return {};
  }

  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  const result = {};

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const separatorIndex = line.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    let value = line.slice(separatorIndex + 1).trim();

    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }

    result[key] = value;
  }

  return result;
}

function boolFromEnv(value, fallback = false) {
  if (value == null || value === "") {
    return fallback;
  }

  return ["1", "true", "yes", "on"].includes(String(value).toLowerCase());
}

function parseTimestampFromEnv(value) {
  if (value == null || value === "") {
    return null;
  }

  const trimmed = String(value).trim();
  if (/^\d+$/.test(trimmed)) {
    const numeric = Number(trimmed);
    return numeric < 1_000_000_000_000 ? numeric * 1000 : numeric;
  }

  const parsed = Date.parse(trimmed);
  return Number.isNaN(parsed) ? null : parsed;
}

function getEnv() {
  const fileValues = parseEnvFile(path.join(process.cwd(), ".env"));
  return { ...fileValues, ...process.env };
}

export function getConfig() {
  if (cachedConfig) {
    return cachedConfig;
  }

  const env = getEnv();
  const coverWhaleHasCredentials = Boolean(
    (env.COVERWHALE_USERNAME && env.COVERWHALE_PASSWORD) || env.COVERWHALE_ACCESS_TOKEN
  );
  const coverWhaleHasAppCredentials = Boolean(
    (env.COVERWHALE_APP_USERNAME || env.COVERWHALE_USERNAME) && (env.COVERWHALE_APP_PASSWORD || env.COVERWHALE_PASSWORD)
  );
  const mvrNowHasLiveConfig = Boolean(env.MVRNOW_USERNAME && env.MVRNOW_ACCOUNT_CODE && env.MVRNOW_PASSWORD);
  const fmcsaHasCredentials = Boolean(env.FMCSA_WEB_KEY);

  cachedConfig = {
    port: Number(env.PORT || 3000),
    database: {
      url: env.DATABASE_URL || "",
      ssl: boolFromEnv(env.DATABASE_SSL, false),
      maxConnections: Number(env.DATABASE_MAX_CONNECTIONS || 5),
      filePath:
        env.DATABASE_FILE_PATH || path.join(process.cwd(), "tmp", "greenlite-cw-api-1-storage.json")
    },
    agency: {
      FirstName: env.AGENCY_FIRST_NAME || "Duncan",
      LastName: env.AGENCY_LAST_NAME || "Furrh",
      Phone: env.AGENCY_PHONE || "9034079474",
      Email: env.AGENCY_EMAIL || "duncan@greenliteinsurance.com",
      AgencyName: env.AGENCY_NAME || "GreenLite Insurance Agency",
      Street: env.AGENCY_STREET || "406 W Grand Ave",
      City: env.AGENCY_CITY || "Marshall",
      State: env.AGENCY_STATE || "TX",
      Zip: env.AGENCY_ZIP || "75670"
    },
    coverWhale: {
      baseUrl: env.COVERWHALE_BASE_URL || "https://api.coverwhale.com",
      tokenUrl: env.COVERWHALE_TOKEN_URL || "https://api.coverwhale.com/authentication",
      appBaseUrl: env.COVERWHALE_APP_BASE_URL || "https://app.coverwhale.com",
      username: env.COVERWHALE_USERNAME || "",
      password: env.COVERWHALE_PASSWORD || "",
      appUsername: env.COVERWHALE_APP_USERNAME || env.COVERWHALE_USERNAME || "",
      appPassword: env.COVERWHALE_APP_PASSWORD || env.COVERWHALE_PASSWORD || "",
      accessToken: env.COVERWHALE_ACCESS_TOKEN || "",
      accessTokenExpiresAt: parseTimestampFromEnv(env.COVERWHALE_ACCESS_TOKEN_EXPIRES_AT),
      bindMethod: String(env.COVERWHALE_BIND_METHOD || "PUT").toUpperCase(),
      bindPathTemplate: env.COVERWHALE_BIND_PATH_TEMPLATE || "/bind",
      useSampleResponses: boolFromEnv(env.COVERWHALE_USE_SAMPLE_RESPONSES, !coverWhaleHasCredentials),
      appUseSampleResponses: boolFromEnv(env.COVERWHALE_APP_USE_SAMPLE_RESPONSES, !coverWhaleHasAppCredentials)
    },
    mvrNow: {
      baseUrl: env.MVRNOW_BASE_URL || "https://mvrnow.com",
      username: env.MVRNOW_USERNAME || "",
      accountCode: env.MVRNOW_ACCOUNT_CODE || "",
      password: env.MVRNOW_PASSWORD || "",
      loginType: env.MVRNOW_LOGIN_TYPE || "agent",
      appBasePath: env.MVRNOW_APP_BASE_PATH || "/usd",
      apiKey: env.MVRNOW_API_KEY || "",
      apiKeyHeaderName: env.MVRNOW_API_KEY_HEADER || "x-api-key",
      metadataEmployeePathTemplate:
        env.MVRNOW_METADATA_EMPLOYEE_PATH_TEMPLATE || "/usd/UserDetails/GetEmployee/?agencyCode={accountCode}",
      metadataDppaPathTemplate:
        env.MVRNOW_METADATA_DPPA_PATH_TEMPLATE || "/usd/GetAllInfo/GetAgencyDppaCode/?userCode={accountCode}",
      orderPath: env.MVRNOW_ORDER_PATH || "/usd/GetAllInfo/OrderMVR/",
      useSampleResponses: boolFromEnv(env.MVRNOW_USE_SAMPLE_RESPONSES, !mvrNowHasLiveConfig)
    },
    fmcsa: {
      webKey: env.FMCSA_WEB_KEY || "",
      lookupUrlTemplate:
        env.FMCSA_LOOKUP_URL_TEMPLATE ||
        "https://mobile.fmcsa.dot.gov/qc/services/carriers/{dotNumber}?webKey={webKey}&format=json",
      useSampleResponses: boolFromEnv(env.FMCSA_USE_SAMPLE_RESPONSES, !fmcsaHasCredentials)
    }
  };

  return cachedConfig;
}
