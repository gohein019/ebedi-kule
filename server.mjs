// ─────────────────────────────────────────────────────────────
//  BAĞIMLILIKSIZ HTTP + WEBSOCKET (RFC 6455) SUNUCUSU
//  Harici paket gerektirmez — Node.js yerleşik http/crypto ile çalışır.
//  • Statik dosyaları sunar (/index.html, /src/*, /assets/*)
//  • /ws üzerinden açık lobi (hub:40+) ve çok oyunculu kat (floor:41+)
//    odalarını gerçek zamanlı senkronize eder.
// ─────────────────────────────────────────────────────────────
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const rel = urlPath === '/' ? '/index.html' : urlPath;
  const filePath = path.normalize(path.join(ROOT, rel));
  if (!filePath.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  fs.readFile(filePath, (err, buf) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    const ext = path.extname(filePath).toLowerCase();
    const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' };
    if (ext === '.zip') headers['Content-Disposition'] = `attachment; filename="${path.basename(filePath)}"`;
    res.writeHead(200, headers);
    res.end(buf);
  });
});

// ── Minimal RFC 6455 WebSocket ──────────────────────────────
let NEXT_ID = 1;
const clients = new Map(); // id -> { socket, room, state }

function wsSend(sock, obj) {
  if (sock.destroyed) return;
  const payload = Buffer.from(JSON.stringify(obj), 'utf8');
  const len = payload.length;
  let head;
  if (len < 126) { head = Buffer.from([0x81, len]); }
  else if (len < 65536) { head = Buffer.alloc(4); head[0] = 0x81; head[1] = 126; head.writeUInt16BE(len, 2); }
  else { return; }
  sock.write(Buffer.concat([head, payload]));
}

function broadcastRoom(room, obj, exceptId = null) {
  if (!room) return;
  for (const [id, c] of clients) {
    if (c.room === room && id !== exceptId) wsSend(c.socket, obj);
  }
}

server.on('upgrade', (req, socket) => {
  if ((req.url || '').split('?')[0] !== '/ws') { socket.destroy(); return; }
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
      else if (len === 127) { socket.destroy(); return; }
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
    if (prev) broadcastRoom(prev, { t: 'left', id });
  };
  socket.on('close', cleanup);
  socket.on('error', cleanup);
});

function onClientMessage(c, m) {
  switch (m.t) {
    case 'join': {
      if (c.room && c.room !== m.room) broadcastRoom(c.room, { t: 'left', id: c.id }, c.id);
      c.room = String(m.room || '').slice(0, 32);
      c.state = m.state || null;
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
      if (prev) broadcastRoom(prev, { t: 'left', id: c.id }, c.id);
      break;
    }
    case 'state':
      c.state = m.state;
      if (c.room) broadcastRoom(c.room, { t: 'state', id: c.id, state: c.state }, c.id);
      break;
    case 'fx':
      if (c.room) broadcastRoom(c.room, { t: 'fx', id: c.id, x: m.x, z: m.z, r: m.r, color: m.color }, c.id);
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
