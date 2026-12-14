import { createServer as httpServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { pathToFileURL } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { Rooms } from './rooms.mjs';

const page = new URL('../play/index.html', import.meta.url);
const loopback = new Set(['localhost', '127.0.0.1', '[::1]']);

function addresses() {
  const addresses = Object.values(networkInterfaces()).flat()
    .filter(n => n.family === 'IPv4' && !n.internal)
    .map(n => n.address);
  const privateIp = address => /^(10\.|192\.168\.|172\.(1[6789]|2\d|3[01])\.)/.test(address);
  return [...new Set(addresses)].sort((a, b) => Number(privateIp(b)) - Number(privateIp(a)));
}
function links(port) {
  return addresses().map(ip => 'http://' + ip + ':' + port);
}

// Quick Tunnel keeps the public Host and Origin on the local HTTP hop.
// Do not use X-Forwarded-* to relax same-origin checks.
function acceptsOrigin({ origin, host }) {
  try {
    const url = new URL(origin);
    return url.origin === origin && ['http:', 'https:'].includes(url.protocol) &&
      url.host === host?.toLowerCase() && (loopback.has(url.hostname) ||
        addresses().includes(url.hostname) ||
        (url.protocol === 'https:' && /^[a-z0-9-]+\.trycloudflare\.com$/.test(url.hostname)));
  } catch {
    return false;
  }
}

function serve(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cache-Control', 'no-store');
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405, { Allow: 'GET, HEAD' }).end();
  if (!['/', '/index.html'].includes(req.url.split('?')[0])) return res.writeHead(404).end();
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  if (req.method === 'HEAD') return res.end();
  // Fixed path, independent of request input. Never mount a directory here.
  const file = createReadStream(page);
  res.on('close', () => file.destroy());
  file.on('error', () => {
    if (res.headersSent) res.destroy();
    else res.writeHead(503).end('缺少游戏页面，请先运行 npm run build。');
  });
  file.pipe(res);
}

export function createServer({ pace = 1 } = {}) {
  const server = httpServer(serve);
  const directory = new Rooms(pace);
  server.rooms = directory.rooms;
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 4096, perMessageDeflate: false });
  server.on('upgrade', (req, socket, head) => {
    socket.on('error', () => socket.destroy());
    if (req.url !== '/ws' || !acceptsOrigin(req.headers) || sockets.clients.size >= 128) {
      return socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
    }
    sockets.handleUpgrade(req, socket, head, ws => {
      const peer = {
        send(message) {
          if (ws.readyState !== WebSocket.OPEN) return;
          if (ws.bufferedAmount > 2 * 1024 * 1024) return ws.terminate();
          ws.send(JSON.stringify(message));
        },
        close() { ws.close(4001, 'Replaced'); },
      };
      ws.alive = true;
      ws.on('pong', () => { ws.alive = true; });
      ws.on('error', () => ws.terminate());
      ws.on('close', () => peer.room?.disconnect(peer));
      let budget = 60, time = Date.now();
      ws.on('message', (data, binary) => {
        if (ws.readyState !== WebSocket.OPEN) return;
        if (binary) return ws.close(1003, 'JSON text only');
        const now = Date.now();
        budget = Math.min(60, budget + (now - time) * 0.02) - 1;
        time = now;
        if (budget < 0) return ws.close(1008, 'Too many messages');
        let message;
        try { message = JSON.parse(data.toString()); }
        catch { return peer.send({ type: 'error', message: '无法识别消息。' }); }
        directory.receive(peer, message);
      });
      peer.send({
        type: 'hello',
        lan: loopback.has(new URL(req.headers.origin).hostname) ? links(server.address().port) : [],
      });
    });
  });

  const heartbeat = setInterval(() => {
    for (const ws of sockets.clients) {
      if (!ws.alive) ws.terminate();
      else {
        ws.alive = false;
        ws.ping();
      }
    }
    directory.sweep();
  }, 15_000);
  heartbeat.unref();
  const close = server.close.bind(server);
  server.close = callback => {
    clearInterval(heartbeat);
    for (const ws of sockets.clients) ws.terminate();
    for (const room of directory.rooms.values()) directory.drop(room);
    sockets.close();
    return close(callback);
  };
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 8798);
  const server = createServer();
  server.on('error', e => {
    console.error(e.code === 'EADDRINUSE' ? '端口已被占用，可改用 PORT=8799 npm run multiplayer' : e.message);
    process.exitCode = 1;
  });
  server.listen(port, '0.0.0.0', () => {
    const local = server.address().port;
    console.log('\n侏罗纪之旅 · 河谷大富翁  |  好友联机');
    console.log('本机    http://localhost:' + local);
    const lan = links(local);
    for (const url of lan) console.log('局域网  ' + url);
    if (!lan.length) console.log('未找到局域网地址，请检查 Wi-Fi。');
    console.log('按 Ctrl+C 停止服务。停服后联机房间和对局会清空。\n');
  });
}
