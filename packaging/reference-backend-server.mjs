#!/usr/bin/env node
/**
 * DROPWORKS Zero-Dependency Reference Backend Server (v1.4.0)
 * Provides live HTTP verification for DW26 license keys, DW1 cloud saves,
 * and DWR1 leaderboard proofs. Run via: npm run server:backend
 */
import http from 'node:http';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import {
  STORE_PRODUCTS,
  computeKeySignature,
  importSaveBundle,
  importRunProof
} from '../src/core/monetization.js';

// shortcut: JSON file store with CORS * for self-hosted indie use; swap for Postgres/Firestore + rate limiting in multi-tenant production
function readDb(dbFile) {
  if (dbFile && fs.existsSync(dbFile)) {
    try {
      return JSON.parse(fs.readFileSync(dbFile, 'utf8'));
    } catch {
      /* reset corrupt file */
    }
  }
  return { claimedKeys: {}, saves: {}, leaderboard: [] };
}

function writeDb(dbFile, db) {
  if (!dbFile) return;
  fs.writeFileSync(dbFile, JSON.stringify(db, null, 2) + '\n', 'utf8');
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      if (raw.length < 1_000_000) raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve(null);
      }
    });
  });
}

export function createReferenceBackendServer({ dbFile = null } = {}) {
  const db = readDb(dbFile);

  return http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
      });
      res.end();
      return;
    }

    const url = new URL(req.url || '/', 'http://localhost');
    if (req.method === 'GET' && url.pathname === '/api/health') {
      sendJson(res, 200, { ok: true, service: 'dropworks-backend', version: '1.4.0' });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/keys/verify') {
      const body = await readJsonBody(req);
      const key = String(body?.key || '').trim().toUpperCase().replace(/\s+/g, '');
      const callsign = String(body?.callsign || 'FOREMAN').trim().slice(0, 14) || 'FOREMAN';
      const parts = key.split('-');
      if (parts.length !== 4 || parts[0] !== 'DW26') {
        sendJson(res, 400, { ok: false, reason: 'format' });
        return;
      }
      const [, sku, nonce, sig] = parts;
      const product = Object.values(STORE_PRODUCTS).find((p) => p.sku === sku);
      if (!product) {
        sendJson(res, 400, { ok: false, reason: 'sku' });
        return;
      }
      if (!/^[0-9A-Z]{6}$/.test(nonce) || computeKeySignature(sku, nonce) !== sig) {
        sendJson(res, 403, { ok: false, reason: 'signature' });
        return;
      }
      const prev = db.claimedKeys[key];
      if (prev && prev.callsign !== callsign) {
        sendJson(res, 409, { ok: false, reason: 'claimed_other' });
        return;
      }
      db.claimedKeys[key] = { callsign, productId: product.id, claimedAt: Date.now() };
      writeDb(dbFile, db);
      sendJson(res, 200, { ok: true, productId: product.id });
      return;
    }

    if (url.pathname.startsWith('/api/saves/')) {
      const callsign = decodeURIComponent(url.pathname.slice('/api/saves/'.length)).trim().slice(0, 14);
      if (!callsign) {
        sendJson(res, 400, { ok: false, reason: 'callsign' });
        return;
      }
      if (req.method === 'PUT') {
        const body = await readJsonBody(req);
        const parsed = importSaveBundle(body?.bundle);
        if (!parsed.ok) {
          sendJson(res, 400, { ok: false, reason: parsed.reason });
          return;
        }
        const updatedAt = Date.now();
        db.saves[callsign] = { bundle: String(body.bundle), updatedAt };
        writeDb(dbFile, db);
        sendJson(res, 200, { ok: true, updatedAt });
        return;
      }
      if (req.method === 'GET') {
        const saved = db.saves[callsign];
        if (!saved) {
          sendJson(res, 404, { ok: false, reason: 'not_found' });
          return;
        }
        sendJson(res, 200, { ok: true, ...saved });
        return;
      }
    }

    if (url.pathname === '/api/leaderboard') {
      if (req.method === 'POST') {
        const body = await readJsonBody(req);
        const parsed = importRunProof(body?.proof);
        if (!parsed.ok) {
          sendJson(res, 400, { ok: false, reason: parsed.reason });
          return;
        }
        const entry = parsed.entry;
        const dup = db.leaderboard.some(
          (e) => e.callsign === entry.callsign && e.seed === entry.seed && e.totalOutput === entry.totalOutput
        );
        if (!dup) {
          db.leaderboard.push(entry);
          db.leaderboard.sort((a, b) => b.totalOutput - a.totalOutput);
          db.leaderboard = db.leaderboard.slice(0, 50);
          writeDb(dbFile, db);
        }
        sendJson(res, 200, { ok: true, entries: db.leaderboard });
        return;
      }
      if (req.method === 'GET') {
        const seed = url.searchParams.get('seed') || '';
        const entries = seed
          ? db.leaderboard.filter((e) => e.seed === seed).sort((a, b) => b.totalOutput - a.totalOutput)
          : db.leaderboard;
        sendJson(res, 200, { ok: true, entries });
        return;
      }
    }

    sendJson(res, 404, { ok: false, reason: 'not_found' });
  });
}

const isCli = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isCli) {
  const port = Number(process.env.PORT || 8787);
  const server = createReferenceBackendServer({ dbFile: './dropworks-cloud-db.json' });
  server.listen(port, '127.0.0.1', () => {
    console.log(`DROPWORKS reference backend listening on http://127.0.0.1:${port}`);
  });
}
