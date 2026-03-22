#!/usr/bin/env node

import fs from "node:fs/promises";
import { createWriteStream } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn, spawnSync } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

import { chromium } from "playwright";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..", "..");

const args = parseArgs(process.argv.slice(2));

if (args.help) {
  printHelp();
  process.exit(0);
}

const port = Number(args.port || process.env.PORT || 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`Invalid port: ${args.port || process.env.PORT || "unknown"}`);
}

const baseUrl = args.baseUrl || `http://127.0.0.1:${port}`;
const artifactsDir = await createArtifactsDir(args.outputDir);
const workflowInput = buildWorkflowInput();
const browserConsole = [];

let managedServer = null;
let browser;
let browserChannel;
let context;
let page;

try {
  managedServer = await ensureServer({
    baseUrl,
    port,
    shouldStart: !args.noServer,
    forceSampleMode: !args.live,
    artifactsDir
  });
  const launchedBrowser = await launchBrowser({
    headless: !args.headed,
    requestedChannel: args.channel
  });
  browser = launchedBrowser.browser;
  browserChannel = launchedBrowser.channel;
  context = await browser.newContext({
    viewport: { width: 1440, height: 1600 },
    ignoreHTTPSErrors: true
  });
  await context.tracing.start({ screenshots: true, snapshots: true });

  page = await context.newPage();
  page.on("console", (message) => {
    browserConsole.push(`[${message.type()}] ${message.text()}`);
  });
  page.on("pageerror", (error) => {
    browserConsole.push(`[pageerror] ${error.message}`);
  });

  const results = await runWorkflow(page, {
    baseUrl,
    artifactsDir,
    workflowInput
  });

  const summary = {
    baseUrl,
    browserChannel,
    artifactsDir,
    usingExistingServer: !managedServer,
    effectiveDate: workflowInput.effectiveDate,
    quoteStatus: results.quoteResponse.status,
    quoteSubmissionNumber: results.quoteResponse.submission_number
  };

  await fs.writeFile(path.join(artifactsDir, "summary.json"), JSON.stringify(summary, null, 2));

  console.log("Playwright workflow completed successfully.");
  console.log(`Artifacts: ${artifactsDir}`);
  console.log(`Quote status: ${results.quoteResponse.status}`);
  console.log(`Submission: ${results.quoteResponse.submission_number}`);
} catch (error) {
  if (page) {
    try {
      await page.screenshot({
        path: path.join(artifactsDir, "failure.png"),
        fullPage: true
      });
    } catch {
      // Best-effort artifact capture.
    }
  }

  console.error(`Playwright workflow failed: ${error.message}`);
  console.error(`Artifacts (partial): ${artifactsDir}`);
  process.exitCode = 1;
} finally {
  await fs.writeFile(path.join(artifactsDir, "browser-console.log"), browserConsole.join("\n"), "utf8");

  if (context) {
    try {
      await context.tracing.stop({ path: path.join(artifactsDir, "trace.zip") });
    } catch {
      // Ignore tracing shutdown failures.
    }
  }

  await context?.close().catch(() => {});
  await browser?.close().catch(() => {});

  if (managedServer) {
    await stopServer(managedServer);
  }
}

async function runWorkflow(page, { baseUrl, artifactsDir, workflowInput }) {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "1. FMCSA Prefill" }).waitFor();

  await fillField(page, "lookup.dotNumber", workflowInput.dotNumber);

  const lookupPayload = await clickAndReadJson(page, {
    action: "lookup-fmcsa",
    responseUrl: new URL(`/api/fmcsa/${encodeURIComponent(workflowInput.dotNumber)}`, baseUrl).toString()
  });
  await fs.writeFile(path.join(artifactsDir, "lookup-response.json"), JSON.stringify(lookupPayload, null, 2));

  await page.getByText(new RegExp(`FMCSA lookup completed.*DOT ${workflowInput.dotNumber}`, "i")).waitFor();
  await waitForInputValue(page, "business.legalName", (value) => value.trim().length > 0);

  for (const [fieldPath, value] of Object.entries(workflowInput.fields)) {
    await fillField(page, fieldPath, value);
  }

  const previewPayload = await clickAndReadJson(page, {
    action: "preview",
    responseUrl: new URL("/api/coverwhale/preview", baseUrl).toString()
  });
  await fs.writeFile(path.join(artifactsDir, "payload-preview.json"), JSON.stringify(previewPayload.payload, null, 2));
  await waitForPanelText(page, "Payload preview", (text) => text.includes('"insuredInformation"'));
  await assertNoValidationErrors(page);

  const indicationPayload = await clickAndReadJson(page, {
    action: "indication",
    responseUrl: new URL("/api/coverwhale/indication", baseUrl).toString()
  });
  await fs.writeFile(
    path.join(artifactsDir, "indication-response.json"),
    JSON.stringify(indicationPayload.response, null, 2)
  );
  await waitForPanelText(page, "Latest response", (text) => text.includes('"status": "Indicated"'));

  const quotePayload = await clickAndReadJson(page, {
    action: "quote",
    responseUrl: new URL("/api/coverwhale/quote", baseUrl).toString()
  });
  await fs.writeFile(path.join(artifactsDir, "quote-response.json"), JSON.stringify(quotePayload.response, null, 2));
  await waitForPanelText(page, "Latest response", (text) => text.includes('"status": "Quoted"'));
  await assertNoValidationErrors(page);

  await page.screenshot({
    path: path.join(artifactsDir, "final-page.png"),
    fullPage: true
  });

  return {
    lookupPayload,
    previewPayload,
    indicationResponse: indicationPayload.response,
    quoteResponse: quotePayload.response
  };
}

async function clickAndReadJson(page, { action, responseUrl }) {
  const responsePromise = page.waitForResponse((response) => {
    return response.url() === responseUrl;
  });

  await page.locator(`[data-action="${action}"]`).click();

  const response = await responsePromise;
  const payload = await response.json();

  if (!response.ok()) {
    const message = payload.error || JSON.stringify(payload);
    throw new Error(`${action} request failed (${response.status()}): ${message}`);
  }

  return payload;
}

async function fillField(page, fieldPath, value) {
  const locator = page.locator(`[data-path="${fieldPath}"]`);
  await locator.waitFor({ state: "visible" });
  await locator.fill(String(value));
}

async function waitForInputValue(page, fieldPath, predicate, timeoutMs = 15000) {
  const locator = page.locator(`[data-path="${fieldPath}"]`);
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    const value = await locator.inputValue();
    if (predicate(value)) {
      return value;
    }
    await delay(200);
  }

  throw new Error(`Timed out waiting for ${fieldPath} to update.`);
}

async function waitForPanelText(page, heading, predicate, timeoutMs = 15000) {
  const panel = page
    .locator(".sidebar-card")
    .filter({ has: page.getByRole("heading", { name: new RegExp(`^${escapeRegExp(heading)}$`, "i") }) })
    .locator("pre");

  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    const text = (await panel.textContent()) || "";
    if (predicate(text)) {
      return text;
    }
    await delay(200);
  }

  throw new Error(`Timed out waiting for the ${heading} panel to update.`);
}

async function assertNoValidationErrors(page) {
  const errors = await page.locator(".error-list li").allTextContents();
  if (errors.length) {
    throw new Error(`Validation errors returned by the UI: ${errors.join(" | ")}`);
  }
}

async function ensureServer({ baseUrl, port, shouldStart, forceSampleMode, artifactsDir }) {
  if (await isHealthy(baseUrl)) {
    return null;
  }

  if (!shouldStart || !isLoopbackUrl(baseUrl)) {
    throw new Error(`No healthy app responded at ${baseUrl}. Start the app first or use a local base URL.`);
  }

  const stdoutPath = path.join(artifactsDir, "server.stdout.log");
  const stderrPath = path.join(artifactsDir, "server.stderr.log");
  const stdoutStream = createWriteStream(stdoutPath);
  const stderrStream = createWriteStream(stderrPath);
  let stderrTail = "";

  const child = spawn(process.execPath, ["server.js"], {
    cwd: repoRoot,
    env: {
      ...process.env,
      PORT: String(port),
      ...(forceSampleMode
        ? {
            COVERWHALE_USE_SAMPLE_RESPONSES: "true",
            FMCSA_USE_SAMPLE_RESPONSES: "true"
          }
        : {})
    },
    stdio: ["ignore", "pipe", "pipe"]
  });

  child.stdout.pipe(stdoutStream);
  child.stderr.pipe(stderrStream);
  child.stderr.on("data", (chunk) => {
    stderrTail = `${stderrTail}${chunk.toString("utf8")}`.slice(-4000);
  });

  try {
    await waitForServer(child, baseUrl, 20000);
    return { child, stdoutStream, stderrStream };
  } catch (error) {
    stdoutStream.end();
    stderrStream.end();
    await stopServer({ child, stdoutStream, stderrStream });
    throw new Error(`${error.message}${stderrTail ? `\n${stderrTail.trim()}` : ""}`);
  }
}

async function waitForServer(child, baseUrl, timeoutMs) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    if (child.exitCode != null) {
      throw new Error(`Local server exited early with code ${child.exitCode}.`);
    }

    if (await isHealthy(baseUrl)) {
      return;
    }

    await delay(250);
  }

  throw new Error(`Timed out waiting for ${baseUrl}/api/health to become ready.`);
}

async function isHealthy(baseUrl) {
  try {
    const response = await fetch(new URL("/api/health", baseUrl));
    if (!response.ok) {
      return false;
    }

    const payload = await response.json();
    return payload.ok === true;
  } catch {
    return false;
  }
}

function isLoopbackUrl(baseUrl) {
  try {
    const url = new URL(baseUrl);
    return ["127.0.0.1", "localhost"].includes(url.hostname);
  } catch {
    return false;
  }
}

async function stopServer(serverHandle) {
  const { child, stdoutStream, stderrStream } = serverHandle;

  if (child.exitCode == null) {
    child.kill();
    const exited = await waitForExit(child, 5000);

    if (!exited && process.platform === "win32" && child.pid) {
      spawnSync("taskkill", ["/pid", String(child.pid), "/t", "/f"], { stdio: "ignore" });
      await waitForExit(child, 3000);
    }
  }

  stdoutStream.end();
  stderrStream.end();
}

function waitForExit(child, timeoutMs) {
  if (child.exitCode != null) {
    return Promise.resolve(true);
  }

  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      cleanup();
      resolve(false);
    }, timeoutMs);

    function cleanup() {
      clearTimeout(timer);
      child.off("exit", onExit);
    }

    function onExit() {
      cleanup();
      resolve(true);
    }

    child.once("exit", onExit);
  });
}

async function launchBrowser({ headless, requestedChannel }) {
  const channelsToTry = requestedChannel
    ? [requestedChannel]
    : ["msedge", "chrome", "chromium"];
  const errors = [];

  for (const channel of channelsToTry) {
    try {
      if (channel === "chromium") {
        return {
          browser: await chromium.launch({ headless }),
          channel
        };
      }

      return {
        browser: await chromium.launch({
          channel,
          headless
        }),
        channel
      };
    } catch (error) {
      errors.push(`${channel}: ${error.message}`);
    }
  }

  throw new Error(
    `Unable to launch a browser. Tried ${channelsToTry.join(", ")}.\n` +
      `If you want bundled Chromium, run "npx playwright install chromium" first.\n` +
      errors.join("\n")
  );
}

function buildWorkflowInput() {
  const effectiveDate = formatDate(addDays(new Date(), 30));

  return {
    dotNumber: "1981247",
    effectiveDate,
    fields: {
      "business.contactFirstName": "Duncan",
      "business.contactLastName": "Furrh",
      "business.email": "insured@example.com",
      "business.contactEmail": "duncan@example.com",
      "radius.annualMileage": "26169",
      "vehicles.0.vin": "1FVACXDT0FHGF8486",
      "vehicles.0.year": "2015",
      "vehicles.0.make": "FREIGHTLINER",
      "vehicles.0.model": "M2",
      "vehicles.0.value": "52000",
      "drivers.0.firstName": "JORGE",
      "drivers.0.lastName": "MEJIA",
      "drivers.0.licenseState": "NJ",
      "drivers.0.licenseNumber": "2357659",
      "drivers.0.dateOfBirth": "1966-03-27",
      "drivers.0.dateOfHire": "2023-03-10",
      "drivers.0.yearsExperience": "14",
      "coverage.effectiveDate": effectiveDate
    }
  };
}

function addDays(date, numberOfDays) {
  return new Date(date.getTime() + numberOfDays * 24 * 60 * 60 * 1000);
}

function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

async function createArtifactsDir(outputOverride) {
  const root = outputOverride
    ? path.resolve(repoRoot, outputOverride)
    : path.join(repoRoot, "output", "playwright", "consumer-intake");
  const directory = path.join(root, timestamp());
  await fs.mkdir(directory, { recursive: true });
  return directory;
}

function timestamp() {
  return new Date().toISOString().replaceAll(":", "-").replace(/\.\d{3}Z$/, "Z");
}

function parseArgs(argv) {
  const parsed = {};

  for (const argument of argv) {
    if (argument === "--headed") {
      parsed.headed = true;
      continue;
    }

    if (argument === "--no-server") {
      parsed.noServer = true;
      continue;
    }

    if (argument === "--live") {
      parsed.live = true;
      continue;
    }

    if (argument === "--help" || argument === "-h") {
      parsed.help = true;
      continue;
    }

    if (argument.startsWith("--base-url=")) {
      parsed.baseUrl = argument.slice("--base-url=".length);
      continue;
    }

    if (argument.startsWith("--channel=")) {
      parsed.channel = argument.slice("--channel=".length);
      continue;
    }

    if (argument.startsWith("--port=")) {
      parsed.port = argument.slice("--port=".length);
      continue;
    }

    if (argument.startsWith("--output-dir=")) {
      parsed.outputDir = argument.slice("--output-dir=".length);
      continue;
    }

    throw new Error(`Unknown argument: ${argument}`);
  }

  return parsed;
}

function printHelp() {
  console.log(`Usage: npm run playwright:intake -- [options]

Options:
  --headed                  Run the browser visibly instead of headless.
  --base-url=<url>          Target an already-running app.
  --channel=<name>          Browser channel to use (default: msedge).
  --port=<number>           Port to use when auto-starting the local server.
  --live                    Use the .env live/sample settings when auto-starting the server.
  --no-server               Do not auto-start a local server if the app is down.
  --output-dir=<path>       Override the artifact directory root.
  --help                    Show this message.
`);
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
