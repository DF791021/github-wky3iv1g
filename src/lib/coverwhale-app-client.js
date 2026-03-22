import { normalizeFmcsaCarrier } from "./fmcsa-client.js";

function cookiePartsFromResponse(response) {
  return (response.headers.getSetCookie ? response.headers.getSetCookie() : []).map((cookie) => cookie.split(";")[0]);
}

function mergeCookies(cookieParts) {
  const cookieMap = new Map();
  for (const part of cookieParts) {
    const [name, ...rest] = part.split("=");
    cookieMap.set(name, rest.join("="));
  }

  return [...cookieMap.entries()].map(([name, value]) => `${name}=${value}`).join("; ");
}

function buildUrl(baseUrl, path) {
  return new URL(path, baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`).toString();
}

function extractCsrfToken(html) {
  const match = html.match(/name="_token" value="([^"]+)"/i);
  return match?.[1] ?? null;
}

function getAppCredentials(config) {
  return {
    username: config.appUsername || config.username || "",
    password: config.appPassword || config.password || ""
  };
}

export class CoverWhaleAppClient {
  constructor(config, { fetchImpl = globalThis.fetch } = {}) {
    this.config = config;
    this.fetchImpl = fetchImpl;
    this.cookieHeader = null;
  }

  async login(forceRefresh = false) {
    const credentials = getAppCredentials(this.config);
    if (!credentials.username || !credentials.password) {
      const error = new Error("CoverWhale web-app credentials are not configured.");
      error.statusCode = 500;
      throw error;
    }

    if (!forceRefresh && this.cookieHeader) {
      return this.cookieHeader;
    }

    const loginPageResponse = await this.fetchImpl(buildUrl(this.config.appBaseUrl, "/login"));
    const loginPageHtml = await loginPageResponse.text();
    const csrfToken = extractCsrfToken(loginPageHtml);
    if (!csrfToken) {
      const error = new Error("Could not extract the CoverWhale app CSRF token.");
      error.statusCode = 502;
      throw error;
    }

    const initialCookies = cookiePartsFromResponse(loginPageResponse);
    const form = new URLSearchParams({
      _token: csrfToken,
      email: credentials.username,
      password: credentials.password
    });

    const loginResponse = await this.fetchImpl(buildUrl(this.config.appBaseUrl, "/login"), {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Cookie: mergeCookies(initialCookies)
      },
      body: form.toString(),
      redirect: "manual"
    });

    const location = loginResponse.headers.get("location") || "";
    if (loginResponse.status !== 302 || !/\/transportation(?:$|[/?#])/.test(location)) {
      const loginBody = await loginResponse.text();
      const error = new Error("CoverWhale web-app login did not complete successfully.");
      error.statusCode = 502;
      error.payload = {
        status: loginResponse.status,
        location,
        body: loginBody.slice(0, 1000)
      };
      throw error;
    }

    const loginCookies = cookiePartsFromResponse(loginResponse);
    this.cookieHeader = mergeCookies([...initialCookies, ...loginCookies]);
    return this.cookieHeader;
  }

  async requestJson(path, forceRefresh = false) {
    const cookieHeader = await this.login(forceRefresh);
    const response = await this.fetchImpl(buildUrl(this.config.appBaseUrl, path), {
      headers: {
        Accept: "application/json, text/javascript, */*; q=0.01",
        "X-Requested-With": "XMLHttpRequest",
        Cookie: cookieHeader
      },
      redirect: "manual"
    });

    if (response.status === 302 && /\/login(?:$|[/?#])/.test(response.headers.get("location") || "") && !forceRefresh) {
      return this.requestJson(path, true);
    }

    const text = await response.text();
    let payload;
    try {
      payload = JSON.parse(text);
    } catch {
      const error = new Error("CoverWhale app returned a non-JSON response.");
      error.statusCode = 502;
      error.payload = { status: response.status, body: text.slice(0, 1000) };
      throw error;
    }

    if (!response.ok) {
      const error = new Error(payload?.error || payload?.message || "CoverWhale app request failed.");
      error.statusCode = response.status;
      error.payload = payload;
      throw error;
    }

    return payload;
  }

  async lookupCarrier(dotNumber) {
    const raw = await this.requestJson(`/transportation/fmcsa/${encodeURIComponent(String(dotNumber))}`);
    return {
      source: "coverwhale-app-session",
      carrier: normalizeFmcsaCarrier(raw),
      raw
    };
  }
}
