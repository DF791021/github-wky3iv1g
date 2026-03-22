import test from "node:test";
import assert from "node:assert/strict";

import { CoverWhaleAppClient } from "../src/lib/coverwhale-app-client.js";

function createResponse({ status = 200, body = "", cookies = [], location = "" } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      getSetCookie: () => cookies,
      get(name) {
        if (String(name).toLowerCase() === "location") {
          return location;
        }

        return null;
      }
    },
    text: async () => (typeof body === "string" ? body : JSON.stringify(body))
  };
}

test("login uses dedicated CoverWhale app credentials when configured", async () => {
  const calls = [];
  const client = new CoverWhaleAppClient(
    {
      appBaseUrl: "https://app.coverwhale.com",
      username: "api-user@example.com",
      password: "api-password",
      appUsername: "portal-user@example.com",
      appPassword: "portal-password"
    },
    {
      fetchImpl: async (url, options = {}) => {
        calls.push({ url, options });

        if (calls.length === 1) {
          return createResponse({
            body: '<input type="hidden" name="_token" value="csrf-token">',
            cookies: ["XSRF-TOKEN=initial-xsrf; Path=/; Secure"]
          });
        }

        return createResponse({
          status: 302,
          location: "https://app.coverwhale.com/transportation",
          cookies: ["cover_whale_insurance_platform_session=portal-session; Path=/; HttpOnly"]
        });
      }
    }
  );

  const cookieHeader = await client.login();
  const loginRequestBody = String(calls[1].options.body);

  assert.equal(calls[0].url, "https://app.coverwhale.com/login");
  assert.equal(calls[1].url, "https://app.coverwhale.com/login");
  assert.equal(calls[1].options.method, "POST");
  assert.match(loginRequestBody, /email=portal-user%40example\.com/);
  assert.match(loginRequestBody, /password=portal-password/);
  assert.equal(cookieHeader, "XSRF-TOKEN=initial-xsrf; cover_whale_insurance_platform_session=portal-session");
});

test("requestJson sends the portal ajax headers and merged cookies", async () => {
  const calls = [];
  const client = new CoverWhaleAppClient(
    {
      appBaseUrl: "https://app.coverwhale.com",
      username: "api-user@example.com",
      password: "api-password",
      appUsername: "portal-user@example.com",
      appPassword: "portal-password"
    },
    {
      fetchImpl: async (url, options = {}) => {
        calls.push({ url, options });

        if (calls.length === 1) {
          return createResponse({
            body: '<input type="hidden" name="_token" value="csrf-token">',
            cookies: ["XSRF-TOKEN=initial-xsrf; Path=/; Secure"]
          });
        }

        if (calls.length === 2) {
          return createResponse({
            status: 302,
            location: "https://app.coverwhale.com/transportation",
            cookies: ["cover_whale_insurance_platform_session=portal-session; Path=/; HttpOnly"]
          });
        }

        return createResponse({
          body: {
            dotNumber: "1981247",
            legalName: "J M T EXPRESS TRANSPORT LLC"
          }
        });
      }
    }
  );

  const payload = await client.requestJson("/transportation/fmcsa/1981247");
  const apiRequest = calls[2];

  assert.equal(apiRequest.url, "https://app.coverwhale.com/transportation/fmcsa/1981247");
  assert.equal(apiRequest.options.headers.Accept, "application/json, text/javascript, */*; q=0.01");
  assert.equal(apiRequest.options.headers["X-Requested-With"], "XMLHttpRequest");
  assert.equal(
    apiRequest.options.headers.Cookie,
    "XSRF-TOKEN=initial-xsrf; cover_whale_insurance_platform_session=portal-session"
  );
  assert.equal(payload.legalName, "J M T EXPRESS TRANSPORT LLC");
});
