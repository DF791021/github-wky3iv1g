import { buildMvrNowOrderItem, normalizeMvrNowMetadata, normalizeMvrNowResponse } from "./mvrnow.js";

const DEFAULT_METADATA_CACHE_TTL_MS = 15 * 60 * 1000;
const DEFAULT_REQUEST_TIMEOUT_MS = 30_000;

function splitSetCookieHeader(value) {
  return String(value || "")
    .split(/,(?=[^;]+?=)/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function cookiePartsFromResponse(response) {
  if (typeof response.headers.getSetCookie === "function") {
    return response.headers.getSetCookie().map((cookie) => cookie.split(";")[0]);
  }

  return splitSetCookieHeader(response.headers.get("set-cookie")).map((cookie) => cookie.split(";")[0]);
}

function mergeCookieParts(existingParts = [], newParts = []) {
  const cookieMap = new Map();

  for (const part of [...existingParts, ...newParts]) {
    const [name, ...rest] = String(part || "").split("=");
    if (!name) {
      continue;
    }

    cookieMap.set(name, rest.join("="));
  }

  return [...cookieMap.entries()].map(([name, value]) => `${name}=${value}`);
}

function mergeCookies(existingParts = [], newParts = []) {
  return mergeCookieParts(existingParts, newParts).join("; ");
}

function buildUrl(baseUrl, path) {
  return new URL(path, baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`).toString();
}

function parseUpstreamPayload(text) {
  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

function stripHtml(value) {
  return String(value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeUpstreamMessage(message, fallbackMessage) {
  const rawMessage = stripHtml(message);

  if (/too many login attempts/i.test(rawMessage)) {
    return "MVRNow temporarily locked the login after repeated attempts. Wait a few minutes, then reload the MVRNow options.";
  }

  if (/redirected back to login|default\/login|sign in/i.test(rawMessage)) {
    return "MVRNow redirected the request back to login. Reload the MVRNow options and try again.";
  }

  return rawMessage || fallbackMessage || "MVRNow request failed.";
}

function buildUpstreamError(response, payload, fallbackMessage) {
  const rawMessage =
    payload?.Error ||
    payload?.error ||
    payload?.message ||
    payload?.raw ||
    response.statusText ||
    fallbackMessage ||
    "MVRNow request failed.";

  const message = normalizeUpstreamMessage(rawMessage, fallbackMessage);
  const error = new Error(String(message).slice(0, 300));
  error.statusCode = response.status || 502;
  error.payload = {
    ...(payload || {}),
    upstreamMessage: stripHtml(rawMessage).slice(0, 1000)
  };
  return error;
}

function extractVerificationToken(html) {
  const match = String(html || "").match(/name="__RequestVerificationToken"\s+type="hidden"\s+value="([^"]+)"/i);
  return match?.[1] ?? null;
}

function buildPathFromTemplate(template, accountCode) {
  return String(template || "").replaceAll("{accountCode}", encodeURIComponent(String(accountCode || "").trim()));
}

export class MvrNowClient {
  constructor(config, { fetchImpl = globalThis.fetch } = {}) {
    this.config = config;
    this.fetchImpl = fetchImpl;
    this.session = null;
    this.loginPromise = null;
    this.metadataCache = null;
  }

  #getSignal() {
    return AbortSignal.timeout(Number(this.config.requestTimeoutMs || DEFAULT_REQUEST_TIMEOUT_MS));
  }

  buildHeaders(cookieHeader, extraHeaders = {}) {    const headers = {
      Accept: "application/json, text/plain, */*",
      "X-Requested-With": "XMLHttpRequest",
      ...extraHeaders
    };

    if (cookieHeader) {
      headers.Cookie = cookieHeader;
    }

    if (this.config.apiKey) {
      headers[this.config.apiKeyHeaderName] = this.config.apiKey;
    }

    return headers;
  }

  async login(forceRefresh = false) {
    if (!this.config.username || !this.config.accountCode || !this.config.password) {
      const error = new Error("MVRNow credentials are not configured.");
      error.statusCode = 500;
      throw error;
    }

    if (!forceRefresh && this.session?.cookieHeader) {
      return this.session;
    }

    if (forceRefresh) {
      this.session = null;
    }

    if (!forceRefresh && this.loginPromise) {
      return this.loginPromise;
    }

    const loginAttempt = (async () => {
      let cookieParts = [];
      const homeResponse = await this.fetchImpl(buildUrl(this.config.baseUrl, "/"), {
        redirect: "manual",
        signal: this.#getSignal()
      });
      const homeHtml = await homeResponse.text();
      cookieParts = mergeCookieParts(cookieParts, cookiePartsFromResponse(homeResponse));

      const verificationToken = extractVerificationToken(homeHtml);
      if (!verificationToken) {
        const error = new Error("Could not extract the MVRNow verification token.");
        error.statusCode = 502;
        throw error;
      }

      const loginReferer = buildUrl(this.config.baseUrl, "/");
      const firstStepResponse = await this.fetchImpl(buildUrl(this.config.baseUrl, "/Account/LoginMvrPanelFirstStep"), {
        method: "POST",
        headers: this.buildHeaders(mergeCookies(cookieParts), {
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
          Referer: loginReferer
        }),
        body: new URLSearchParams({
          UserName: this.config.username,
          UserCode: String(this.config.accountCode),
          LoginType: this.config.loginType,
          __RequestVerificationToken: verificationToken
        }).toString(),
        redirect: "manual",
        signal: this.#getSignal()
      });

      cookieParts = mergeCookieParts(cookieParts, cookiePartsFromResponse(firstStepResponse));
      const firstStepPayload = parseUpstreamPayload(await firstStepResponse.text());
      if (!firstStepResponse.ok || firstStepPayload?.Error || !firstStepPayload?.sessionId) {
        throw buildUpstreamError(firstStepResponse, firstStepPayload, "MVRNow first-step login failed.");
      }

      const secondStepResponse = await this.fetchImpl(buildUrl(this.config.baseUrl, "/Account/LoginMvrPanelSecondStep"), {
        method: "POST",
        headers: this.buildHeaders(mergeCookies(cookieParts), {
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
          Referer: loginReferer
        }),
        body: new URLSearchParams({
          Password: this.config.password,
          SessionId: String(firstStepPayload.sessionId),
          LoginType: this.config.loginType,
          __RequestVerificationToken: verificationToken,
          VerificationCode: "",
          PersonalCode: ""
        }).toString(),
        redirect: "manual",
        signal: this.#getSignal()
      });

      cookieParts = mergeCookieParts(cookieParts, cookiePartsFromResponse(secondStepResponse));
      const secondStepPayload = parseUpstreamPayload(await secondStepResponse.text());
      if (!secondStepResponse.ok || secondStepPayload?.Error || !secondStepPayload?.url) {
        throw buildUpstreamError(secondStepResponse, secondStepPayload, "MVRNow second-step login failed.");
      }

      if (secondStepPayload.Is2FAEnable || secondStepPayload.IsPersonalCodeEnable) {
        const error = new Error("MVRNow requires interactive verification for this account.");
        error.statusCode = 502;
        error.payload = secondStepPayload;
        throw error;
      }

      const handoffResponse = await this.fetchImpl(
        buildUrl(this.config.baseUrl, `${this.config.appBasePath}/login/Index/${encodeURIComponent(String(secondStepPayload.url))}`),
        {
          headers: this.buildHeaders(mergeCookies(cookieParts), {
            Referer: loginReferer
          }),
          redirect: "manual",
          signal: this.#getSignal()
        }
      );

      cookieParts = mergeCookieParts(cookieParts, cookiePartsFromResponse(handoffResponse));
      const handoffLocation = handoffResponse.headers.get("location") || "";
      if (handoffResponse.status !== 302 || !handoffLocation.startsWith(this.config.appBasePath)) {
        throw buildUpstreamError(handoffResponse, parseUpstreamPayload(await handoffResponse.text()), "MVRNow login handoff failed.");
      }

      const finalResponse = await this.fetchImpl(buildUrl(this.config.baseUrl, handoffLocation), {
        headers: this.buildHeaders(mergeCookies(cookieParts), {
          Referer: buildUrl(this.config.baseUrl, `${this.config.appBasePath}/UserPanel/General_Info`)
        }),
        redirect: "manual",
        signal: this.#getSignal()
      });

      cookieParts = mergeCookieParts(cookieParts, cookiePartsFromResponse(finalResponse));
      if (finalResponse.status === 302 && /\/Default\/Login(?:$|[/?#])/.test(finalResponse.headers.get("location") || "")) {
        throw buildUpstreamError(finalResponse, parseUpstreamPayload(await finalResponse.text()), "MVRNow redirected back to login.");
      }

      this.session = {
        cookieHeader: mergeCookies(cookieParts),
        verificationToken
      };

      return this.session;
    })().catch((error) => {
      this.session = null;
      throw error;
    });

    if (!forceRefresh) {
      this.loginPromise = loginAttempt;
    }

    try {
      return await loginAttempt;
    } finally {
      if (this.loginPromise === loginAttempt) {
        this.loginPromise = null;
      }
    }
  }

  async requestJson(path, { forceRefresh = false } = {}) {
    const session = await this.login(forceRefresh);
    const response = await this.fetchImpl(buildUrl(this.config.baseUrl, path), {
      headers: this.buildHeaders(session.cookieHeader, {
        Referer: buildUrl(this.config.baseUrl, `${this.config.appBasePath}/UserPanel/General_Info`)
      }),
      redirect: "manual",
      signal: this.#getSignal()
    });

    if (
      response.status === 302 &&
      /\/Default\/Login(?:$|[/?#])/.test(response.headers.get("location") || "") &&
      !forceRefresh
    ) {
      return this.requestJson(path, { forceRefresh: true });
    }

    const payload = parseUpstreamPayload(await response.text());
    if (!response.ok || payload?.Error || payload?.error) {
      throw buildUpstreamError(response, payload, "MVRNow JSON request failed.");
    }

    if (payload?.raw) {
      throw buildUpstreamError(response, payload, "MVRNow returned HTML instead of JSON.");
    }

    return payload;
  }

  async fetchMetadata({ forceRefresh = false } = {}) {
    if (!forceRefresh && this.metadataCache && this.metadataCache.expiresAt > Date.now()) {
      return this.metadataCache.value;
    }

    await this.login(forceRefresh);
    const [employeePayload, dppaPayload] = await Promise.all([
      this.requestJson(buildPathFromTemplate(this.config.metadataEmployeePathTemplate, this.config.accountCode), {
        forceRefresh
      }),
      this.requestJson(buildPathFromTemplate(this.config.metadataDppaPathTemplate, this.config.accountCode), {
        forceRefresh
      })
    ]);

    const result = {
      metadata: normalizeMvrNowMetadata(employeePayload, dppaPayload),
      raw: {
        employeePayload,
        dppaPayload
      }
    };

    this.metadataCache = {
      expiresAt: Date.now() + DEFAULT_METADATA_CACHE_TTL_MS,
      value: result
    };

    return result;
  }

  async orderDriver(driver, metadata, { driverIndex = 0, forceRefresh = false } = {}) {
    const orderItem = buildMvrNowOrderItem(driver, metadata, { driverIndex });
    const session = await this.login(forceRefresh);
    const formData = new FormData();
    formData.append("mvrData", JSON.stringify([orderItem]));

    const response = await this.fetchImpl(buildUrl(this.config.baseUrl, this.config.orderPath), {
      method: "POST",
      headers: this.buildHeaders(session.cookieHeader, {
        Referer: buildUrl(this.config.baseUrl, `${this.config.appBasePath}/UserPanel/General_Info#!/User%20Panel/LicenseSearch`)
      }),
      body: formData,
      redirect: "manual",
      signal: this.#getSignal()
    });

    if (
      response.status === 302 &&
      /\/Default\/Login(?:$|[/?#])/.test(response.headers.get("location") || "") &&
      !forceRefresh
    ) {
      return this.orderDriver(driver, metadata, { driverIndex, forceRefresh: true });
    }

    const payload = parseUpstreamPayload(await response.text());
    if (!response.ok || payload?.Error || payload?.error) {
      throw buildUpstreamError(response, payload, "MVRNow order request failed.");
    }

    return {
      request: orderItem,
      response: payload,
      normalized: normalizeMvrNowResponse(payload, { baseUrl: this.config.baseUrl })
    };
  }
}
