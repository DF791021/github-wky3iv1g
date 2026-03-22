import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

function readEnvValue(key) {
  const envPath = path.join(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return '';
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed.startsWith(key + '=')) continue;
    let val = trimmed.slice(key.length + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    return val;
  }
  return '';
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function devApiPlugin() {
  return {
    name: 'dev-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, `http://${req.headers.host}`);

        if (req.method === 'GET' && url.pathname.startsWith('/api/fmcsa/')) {
          try {
            const dotNumber = decodeURIComponent(url.pathname.replace('/api/fmcsa/', ''));
            if (!dotNumber) {
              sendJson(res, 400, { error: 'DOT number is required.' });
              return;
            }

            const webKey = readEnvValue('FMCSA_WEB_KEY') || process.env.FMCSA_WEB_KEY || '';

            if (!webKey) {
              const { sampleCarrierLookup } = await import('./src/lib/sample-data.js');
              const { createEmptyDraft, hydrateDraftFromCarrier } = await import('./src/lib/intake.js');
              const lookup = { ...sampleCarrierLookup, carrier: { ...sampleCarrierLookup.carrier, dotNumber } };
              const draft = hydrateDraftFromCarrier(createEmptyDraft(), lookup.carrier);
              sendJson(res, 200, { lookup, draft });
              return;
            }

            let lookup, carrier;
            try {
              const fmcsaUrl = `https://mobile.fmcsa.dot.gov/qc/services/carriers/${encodeURIComponent(dotNumber)}?webKey=${encodeURIComponent(webKey)}&format=json`;
              const apiRes = await fetch(fmcsaUrl, {
                headers: { Accept: 'application/json' },
                signal: AbortSignal.timeout(10000),
              });
              const payload = await apiRes.json();

              if (!apiRes.ok) {
                throw new Error(payload?.error || payload?.message || 'FMCSA API error');
              }

              const { normalizeFmcsaCarrier } = await import('./src/lib/fmcsa-client.js');
              carrier = normalizeFmcsaCarrier(payload);
              lookup = { source: 'live', carrier };
            } catch (fetchErr) {
              console.warn('[dev-api] FMCSA API unreachable, using sample data:', fetchErr.message);
              const { sampleCarrierLookup } = await import('./src/lib/sample-data.js');
              const { normalizeFmcsaCarrier } = await import('./src/lib/fmcsa-client.js');
              carrier = { ...sampleCarrierLookup.carrier, dotNumber };
              lookup = { source: 'sample', carrier };
            }

            const { createEmptyDraft, hydrateDraftFromCarrier } = await import('./src/lib/intake.js');
            const draft = hydrateDraftFromCarrier(createEmptyDraft(), carrier);
            sendJson(res, 200, { lookup, draft });
          } catch (err) {
            sendJson(res, err.statusCode || 500, { error: err.message || 'FMCSA lookup failed.' });
          }
          return;
        }

        if (req.method === 'GET' && url.pathname === '/api/draft') {
          try {
            const { createEmptyDraft } = await import('./src/lib/intake.js');
            sendJson(res, 200, {
              draft: createEmptyDraft(),
              draftId: '',
              services: { fmcsa: 'live', coverWhale: 'sample', mvrNow: 'sample' },
              recentDrafts: [],
              recentActivity: [],
              storage: null,
            });
          } catch (err) {
            sendJson(res, 500, { error: err.message });
          }
          return;
        }

        if (req.method === 'GET' && url.pathname === '/api/options') {
          try {
            const { optionsPayload } = await import('./src/lib/options.js');
            sendJson(res, 200, optionsPayload);
          } catch (err) {
            sendJson(res, 500, { error: err.message });
          }
          return;
        }

        if (url.pathname.startsWith('/api/')) {
          sendJson(res, 501, { error: 'This API route requires the backend server (node server.js).' });
          return;
        }

        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), devApiPlugin()],
  server: {
    port: 5173,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  publicDir: 'public',
});
