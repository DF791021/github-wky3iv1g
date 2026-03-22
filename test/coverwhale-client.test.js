import test from "node:test";
import assert from "node:assert/strict";

import { CoverWhaleClient, buildBindRequest, normalizeBindMethod, resolveBindPath } from "../src/lib/coverwhale-client.js";

test("resolveBindPath leaves static bind paths alone", () => {
  assert.equal(resolveBindPath("/bind", "123"), "/bind");
});

test("resolveBindPath interpolates submission number when requested", () => {
  assert.equal(resolveBindPath("/api/v1/bind/{submissionNumber}", "12345"), "/api/v1/bind/12345");
});

test("buildBindRequest adds submission_number when bind path is static", () => {
  const request = buildBindRequest("/bind", "12345", { coverage: { includeAL: "Y" } });
  assert.equal(request.path, "/bind");
  assert.equal(request.body.submission_number, "12345");
  assert.equal(request.body.coverage.includeAL, "Y");
});

test("buildBindRequest avoids duplicating submission_number when path already embeds it", () => {
  const request = buildBindRequest("/api/v1/bind/{submissionNumber}", "12345", { coverage: { includeAL: "Y" } });
  assert.equal(request.path, "/api/v1/bind/12345");
  assert.equal(request.body.submission_number, undefined);
  assert.equal(request.body.coverage.includeAL, "Y");
});

test("normalizeBindMethod defaults to PUT", () => {
  assert.equal(normalizeBindMethod(), "PUT");
  assert.equal(normalizeBindMethod("post"), "POST");
});

test("authenticate uses a configured access token without fetching a new one", async () => {
  let fetchCalled = false;
  const client = new CoverWhaleClient(
    {
      baseUrl: "https://api.coverwhale.com",
      tokenUrl: "https://api.coverwhale.com/authentication",
      accessToken: "existing-token",
      accessTokenExpiresAt: null,
      username: "",
      password: "",
      bindPathTemplate: "/bind",
      bindMethod: "PUT"
    },
    {
      fetchImpl: async () => {
        fetchCalled = true;
        throw new Error("fetch should not be called when a manual access token is configured");
      }
    }
  );

  const token = await client.authenticate();
  assert.equal(token, "existing-token");
  assert.equal(fetchCalled, false);
});

test("authenticate falls back to username/password when a configured access token is expired", async () => {
  let fetchCalled = false;
  const client = new CoverWhaleClient(
    {
      baseUrl: "https://api.coverwhale.com",
      tokenUrl: "https://api.coverwhale.com/authentication",
      accessToken: "expired-token",
      accessTokenExpiresAt: Date.now() - 1000,
      username: "cw.api@autoinsurtech.dev",
      password: "password",
      bindPathTemplate: "/bind",
      bindMethod: "PUT"
    },
    {
      fetchImpl: async (url, options) => {
        fetchCalled = true;
        assert.equal(url, "https://api.coverwhale.com/authentication");
        assert.equal(options.method, "POST");

        return {
          ok: true,
          text: async () =>
            JSON.stringify({
              AccessToken: "fresh-token",
              expiresIn: 3600
            })
        };
      }
    }
  );

  const token = await client.authenticate();
  assert.equal(token, "fresh-token");
  assert.equal(fetchCalled, true);
});

test("request throws when CoverWhale returns a 200 body-level error", async () => {
  const client = new CoverWhaleClient(
    {
      baseUrl: "https://api.coverwhale.com",
      tokenUrl: "https://api.coverwhale.com/authentication",
      accessToken: "existing-token",
      accessTokenExpiresAt: null,
      username: "",
      password: "",
      bindPathTemplate: "/bind",
      bindMethod: "PUT"
    },
    {
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        statusText: "OK",
        text: async () => JSON.stringify({ error: "Submission not found." })
      })
    }
  );

  await assert.rejects(() => client.submissionStatus("missing-id"), {
    message: "Submission not found.",
    statusCode: 200
  });
});
