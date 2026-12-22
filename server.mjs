// ─────────────────────────────────────────────────────────────
//  BAĞIMLILIKSIZ HTTP + WEBSOCKET (RFC 6455) SUNUCUSU
//  Harici paket gerektirmez — Node.js yerleşik http/crypto ile çalışır.
//  • Statik dosyaları sunar (/index.html, /src/*, /assets/*)
//  • /ws üzerinden açık lobi (hub:40+) ve çok oyunculu kat (floor:41+)
//    odalarını gerçek zamanlı senkronize eder.
// ─────────────────────────────────────────────────────────────
import http from 'node:http';
import { gzipSync } from 'node:zlib';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BALANCE } from './src/data/balance.js';
import { BattleRoom } from './src/server/BattleRoom.js';
import { writeBattleFrame } from './src/net/BattleWire.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

const PUBLIC_FILES = new Set(['index.html', 'styles.css']);
const staticCache = new Map();
const server = http.createServer((req, res) => {
  let urlPath;
  try { urlPath = decodeURIComponent((req.url || '/').split('?')[0]); }
  catch { res.writeHead(400); res.end('Bad request'); return; }
  const rel = urlPath === '/' ? 'index.html' : urlPath.slice(1);
  const filePath = path.resolve(ROOT, rel);
  const allowed = path.relative(ROOT, filePath).replaceAll(path.sep, '/');
  if (!PUBLIC_FILES.has(allowed) && !/^(?:assets|src)\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+$/.test(allowed)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  function serve(asset) {
    const compress = asset.gzip && /(?:^|,)\s*gzip(?:\s*;\s*q=(?!0(?:\.0*)?(?:,|$))[0-9.]+)?\s*(?:,|$)/i.test(req.headers['accept-encoding'] || '');
    const etag = compress ? asset.gzipTag : asset.tag;
    const headers = { 'Content-Type': asset.type, 'Cache-Control': asset.cache, ETag: etag, Vary: 'Accept-Encoding' };
    if (compress) headers['Content-Encoding'] = 'gzip';
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, headers); res.end(); return; }
    const body = compress ? asset.gzip : asset.raw;
    res.writeHead(200, { ...headers, 'Content-Length': body.length });
    res.end(req.method === 'HEAD' ? undefined : body);
  }
  const cached = staticCache.get(allowed);
  if (cached) return serve(cached);
  fs.readFile(filePath, (err, raw) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    const type = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    const hash = crypto.createHash('sha256').update(raw).digest('hex').slice(0, 20);
    const gzip = /text|javascript|json|svg/.test(type) && raw.length > 750 ? gzipSync(raw) : null;
    const asset = { type, raw, gzip, tag: `"${hash}"`, gzipTag: `"${hash}-gz"`,
      cache: allowed.startsWith('assets/') ? 'public, max-age=3600' : 'no-cache' };
    staticCache.set(allowed, asset);
    serve(asset);
  });
});

// ── Minimal RFC 6455 WebSocket ──────────────────────────────
const MAX_FRAME_BYTES = 2 * 1024 * 1024;
let NEXT_ID = 1;
const clients = new Map(); // id -> { socket, room, state }
const battles = new Map();
let lastTick = performance.now(), elapsed = 0, frameBudget = 0;
const step = 1 / 30;
let windowStart = performance.now(), steps = 0, runtime = 0, peak = 0, frames = 0, bytes = 0;
const tick = setInterval(() => {
  const now = performance.now();
  elapsed = Math.min(0.14, elapsed + (now - lastTick) / 1000);
  lastTick = now;
  const count = Math.floor(elapsed / step);
  elapsed -= count * step;
  for (let i = 0; i < count; i++) {
    frameBudget += 12;
    const publish = frameBudget >= 30 && i === count - 1;
    if (publish) frameBudget %= 30;
    const started = performance.now();
    for (const [name, battle] of battles) {
      try {
        if (!battle.tick(step, publish)) battles.delete(name);
      } catch (error) {
        if (!battle.lastError || now - battle.lastError >= 2000) {
          console.error('Ortak savaş karesi', name, error);
          battle.lastError = now;
        }
      }
    }
    if (battles.size) {
      const ms = performance.now() - started;
      steps++;
      runtime += ms;
      peak = Math.max(peak, ms);
    }
  }
  if (now - windowStart >= 30000) {
    if (steps) console.info('Savaş ölçümü', { rooms: battles.size, tickMs: +(runtime / steps).toFixed(2),
      peakMs: +peak.toFixed(2), budgetMs: +(1000 * step).toFixed(2), frames, bytesPerFrame: Math.round(bytes / (frames || 1)) });
    steps = runtime = peak = frames = bytes = 0;
    windowStart = now;
  }
}, 1000 / 30);
tick.unref();

function wsSend(sock, obj) {
  if (sock.destroyed) return false;
  const payload = Buffer.from(JSON.stringify(obj), 'utf8');
  const len = payload.length;
  if (obj.t === 'battleFrame' || obj.t === 'battleState') { frames++; bytes += len; }
  let head;
  if (len < 126) { head = Buffer.from([0x81, len]); }
  else if (len < 65536) { head = Buffer.alloc(4); head[0] = 0x81; head[1] = 126; head.writeUInt16BE(len, 2); }
  else if (len <= MAX_FRAME_BYTES) {
    head = Buffer.alloc(10); head[0] = 0x81; head[1] = 127; head.writeBigUInt64BE(BigInt(len), 2);
  } else { return false; }
  sock.write(Buffer.concat([head, payload]));
  return true;
}

function sendBattle(c, message, save) {
  if (message.t !== 'battleState') return wsSend(c.socket, message);
  // Yavaş bağlantıda eski kareleri kuyruğa koyma. Bir sonraki kare en güncel dünyayı taşır.
  if (c.socket.writableLength > 16_384) return false;
  if (!c.wire) return wsSend(c.socket, message.progress ? { ...message, save } : message);
  const { frame, catalog } = writeBattleFrame(message, c.catalog);
  if (!wsSend(c.socket, frame)) return false;
  c.catalog = catalog;
  return true;
}

function broadcastRoom(room, obj, exceptId = null) {
  if (!room) return;
  for (const [id, c] of clients) {
    if (c.room === room && id !== exceptId) wsSend(c.socket, obj);
  }
}

server.on('upgrade', (req, socket) => {
  if ((req.url || '').split('?')[0] !== '/ws') { socket.destroy(); return; }
  socket.setNoDelay(true);
  const key = req.headers['sec-websocket-key'];
  if (!key) { socket.destroy(); return; }
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write([
    'HTTP/1.1 101 Switching Protocols',
    'Upgrade: websocket',
    'Connection: Upgrade',
    `Sec-WebSocket-Accept: ${accept}`,
    '\r\n',
  ].join('\r\n'));

  const id = String(NEXT_ID++);
  const client = { id, socket, room: null, state: null };
  clients.set(id, client);
  wsSend(socket, { t: 'welcome', id });

  let buf = Buffer.alloc(0);
  socket.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= 2) {
      const opcode = buf[0] & 0x0f;
      const masked = (buf[1] & 0x80) !== 0;
      let len = buf[1] & 0x7f;
      let offset = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); offset = 4; }
      else if (len === 127) {
        if (buf.length < 10) return;
        const size = buf.readBigUInt64BE(2);
        if (size > BigInt(MAX_FRAME_BYTES)) { socket.destroy(); return; }
        len = Number(size);
        offset = 10;
      }
      const maskLen = masked ? 4 : 0;
      if (buf.length < offset + maskLen + len) return;
      const data = Buffer.from(buf.subarray(offset + maskLen, offset + maskLen + len));
      if (masked) {
        const mask = buf.subarray(offset, offset + 4);
        for (let i = 0; i < len; i++) data[i] ^= mask[i & 3];
      }
      buf = buf.subarray(offset + maskLen + len);
      if (opcode === 0x8) { socket.end(); return; }
      if (opcode === 0x9) { socket.write(Buffer.from([0x8a, 0])); continue; }
      if (opcode === 0x1) {
        try { onClientMessage(client, JSON.parse(data.toString('utf8'))); } catch { /* yok say */ }
      }
    }
  });

  const cleanup = () => {
    if (!clients.has(id)) return;
    const prev = client.room;
    clients.delete(id);
    if (prev) { battles.get(prev)?.leave(id); broadcastRoom(prev, { t: 'left', id }); }
  };
  socket.on('close', cleanup);
  socket.on('error', cleanup);
});

function onClientMessage(c, m) {
  switch (m.t) {
    case 'ping':
      if (Number.isFinite(m.at)) wsSend(c.socket, { t: 'pong', at: m.at });
      break;
    case 'join': {
      const room = typeof m.room === 'string' ? m.room : '';
      const match = /^(?:party:([A-Z0-9]{1,12}):)?(floor|hub):([0-9]{1,4})$/.exec(room);
      const floor = match ? Number(match[3]) : 0;
      if (!match || floor < 1 || !match[1] && (match[2] === 'floor' ? floor < 41 : floor < 40)) return;
      if (c.room && c.room !== room) {
        battles.get(c.room)?.leave(c.id);
        broadcastRoom(c.room, { t: 'left', id: c.id }, c.id);
      }
      const prefix = match[1] && `party:${match[1]}:`;
      if (prefix && [...clients.values()].filter(other => other !== c && other.room?.startsWith(prefix)).length >= BALANCE.party.limit) {
        c.room = null;
        wsSend(c.socket, { t: 'joinRejected', room, text: 'Partide üç oyuncu var. Başka bir parti kodu seçebilirsin.' });
        return;
      }
      c.room = room;
      c.state = m.state || null;
      if (match[2] === 'floor') {
        if (typeof m.resumeKey !== 'string' || !/^[a-zA-Z0-9-]{16,100}$/.test(m.resumeKey) || !m.save) return;
        let battle = battles.get(room);
        if (!battle) {
          if (battles.size >= 128) {
            wsSend(c.socket, { t: 'battleToast', room, text: 'Sunucu dolu. Biraz sonra tekrar dene.' });
            return;
          }
          battle = new BattleRoom(room, floor);
          battles.set(room, battle);
        }
        c.wire = m.wire === 1;
        c.catalog = new Map();
        if (!battle.join(c.id, m.resumeKey, m.save, (payload, save) => sendBattle(c, payload, save))) {
          c.room = null;
          wsSend(c.socket, { t: 'joinRejected', room, text: 'Bu karşılaşmaya katılamadın. Parti dolu veya başka sekmede açık.' });
        }
        break;
      }
      const list = [];
      for (const [id, other] of clients) {
        if (other.room === c.room && id !== c.id && other.state) list.push({ id, state: other.state });
      }
      wsSend(c.socket, { t: 'peers', list });
      if (c.state) broadcastRoom(c.room, { t: 'state', id: c.id, state: c.state }, c.id);
      break;
    }
    case 'leave': {
      const prev = c.room;
      c.room = null;
      if (prev) { battles.get(prev)?.leave(c.id); broadcastRoom(prev, { t: 'left', id: c.id }, c.id); }
      break;
    }
    case 'battleCommand': {
      const now = Date.now();
      if (!c.commandWindow || now - c.commandWindow > 1000) { c.commandWindow = now; c.commands = 0; }
      if (++c.commands <= 35 && c.room === m.room) battles.get(c.room)?.command(c.id, m);
      break;
    }
    case 'state':
      if (battles.has(c.room)) break;
      c.state = m.state;
      if (c.room) broadcastRoom(c.room, { t: 'state', id: c.id, state: c.state }, c.id);
      break;
    case 'fx':
      if (c.room && !battles.has(c.room)) broadcastRoom(c.room, { t: 'fx', id: c.id, x: m.x, z: m.z, r: m.r, color: m.color }, c.id);
      break;
    case 'chat':
      if (c.room && typeof m.text === 'string') {
        broadcastRoom(c.room, { t: 'chat', id: c.id, name: String(m.name || 'Gezgin').slice(0, 18), cls: m.cls, text: m.text.slice(0, 140) });
      }
      break;
  }
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Ebedi Kule sunucusu hazır: http://localhost:${PORT}`);
});
