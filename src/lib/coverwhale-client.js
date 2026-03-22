function buildUrl(baseUrl, path) {
  return new URL(path, baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`).toString();
}

async function parseJsonResponse(response) {
  const text = await response.text();
  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text);
  } catch (error) {
    const wrappedError = new Error("Expected JSON response from upstream service.");
    wrappedError.statusCode = 502;
    wrappedError.cause = error;
    wrappedError.body = text;
    throw wrappedError;
  }
}

function buildUpstreamError(response, payload) {
  const error = new Error(payload?.error || payload?.message || response.statusText || "Upstream request failed.");
  error.statusCode = response.status;
  error.payload = payload;
  return error;
}

function hasBodyLevelError(payload) {
  return Boolean(
    payload &&
      typeof payload === "object" &&
      !Array.isArray(payload) &&
      (typeof payload.error === "string" || typeof payload.message === "string") &&
      !payload.AccessToken
  );
}

function isTokenUsable(token, expiresAt) {
  if (!token) {
    return false;
  }

  if (!expiresAt) {
    return true;
  }

  return Date.now() < expiresAt - 60_000;
}

const DEFAULT_REQUEST_TIMEOUT_MS = 30_000;

export function resolveBindPath(bindPathTemplate, submissionNumber) {
  if (!bindPathTemplate.includes("{submissionNumber}")) {
    return bindPathTemplate;
  }

  return bindPathTemplate.replace("{submissionNumber}", encodeURIComponent(String(submissionNumber)));
}

export function buildBindRequest(bindPathTemplate, submissionNumber, payload) {
  const path = resolveBindPath(bindPathTemplate, submissionNumber);
  const body = bindPathTemplate.includes("{submissionNumber}")
    ? payload
    : {
        submission_number: String(submissionNumber),
        ...payload
      };

  return { path, body };
}

export function normalizeBindMethod(bindMethod) {
  return String(bindMethod || "PUT").toUpperCase();
}

export class CoverWhaleClient {
  constructor(config, { fetchImpl = globalThis.fetch } = {}) {
    this.config = config;
    this.fetchImpl = fetchImpl;
    this.tokenCache = null;
  }

  async authenticate(forceRefresh = false) {
    if (!forceRefresh && this.tokenCache && Date.now() < this.tokenCache.expiresAt - 60_000) {
      return this.tokenCache.token;
    }

    if (isTokenUsable(this.config.accessToken, this.config.accessTokenExpiresAt)) {
      return this.config.accessToken;
    }

    if (!this.config.username || !this.config.password) {
      const error = new Error(
        this.config.accessToken
          ? "Configured CoverWhale access token is expired, and username/password credentials are not configured."
          : "CoverWhale credentials are not configured."
      );
      error.statusCode = 500;
      throw error;
    }

    const response = await this.fetchImpl(this.config.tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify({
        username: this.config.username,
        password: this.config.password
      }),
      signal: AbortSignal.timeout(Number(this.config.requestTimeoutMs || DEFAULT_REQUEST_TIMEOUT_MS))
    });

    const payload = await parseJsonResponse(response);
    if (!response.ok) {
      throw buildUpstreamError(response, payload);
    }

    const token = payload.AccessToken ?? payload.accessToken ?? payload.token;
    if (!token) {
      const error = new Error("CoverWhale authentication response did not include an access token.");
      error.statusCode = 502;
      error.payload = payload;
      throw error;
    }

    const expiresInSeconds = Number(payload.expiresIn ?? payload.expires_in ?? 86_400);
    this.tokenCache = {
      token,
      expiresAt: Date.now() + expiresInSeconds * 1000
    };

    return token;
  }

  async request(path, { method = "GET", body, headers = {} } = {}) {
    const token = await this.authenticate();
    const requestHeaders = {
      Accept: "application/json",
      AccessToken: token,
      ...headers
    };

    if (body != null) {
      requestHeaders["Content-Type"] = "application/json";
    }

    const response = await this.fetchImpl(buildUrl(this.config.baseUrl, path), {
      method,
      headers: requestHeaders,
      body: body == null ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(Number(this.config.requestTimeoutMs || DEFAULT_REQUEST_TIMEOUT_MS))
    });

    const payload = await parseJsonResponse(response);
    if (!response.ok) {
      throw buildUpstreamError(response, payload);
    }

    if (hasBodyLevelError(payload)) {
      throw buildUpstreamError(response, payload);
    }

    return payload;
  }

  quote(payload) {
    return this.request("/quote", {
      method: "POST",
      body: payload
    });
  }

  indication(payload) {
    return this.request("/indication", {
      method: "POST",
      body: payload
    });
  }

  submissionStatus(submissionNumber) {
    return this.request(`/submission/${encodeURIComponent(String(submissionNumber))}`);
  }

  bind(submissionNumber, payload) {
    const bindRequest = buildBindRequest(this.config.bindPathTemplate, submissionNumber, payload);
    return this.request(bindRequest.path, {
      method: normalizeBindMethod(this.config.bindMethod),
      body: bindRequest.body,
      headers: {
        Accept: "application/json"
      }
    });
  }
}
