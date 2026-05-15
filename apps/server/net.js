const crypto = require("crypto");
const fs = require("fs");
const http = require("http");
const path = require("path");

const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

function createStaticServer(webRoot) {
  return http.createServer((req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const safePath = path.normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, "");
    const filePath = path.join(webRoot, safePath === "/" ? "index.html" : safePath);

    if (!filePath.startsWith(webRoot)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }

    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      res.writeHead(200, { "Content-Type": mime[path.extname(filePath)] || "application/octet-stream" });
      res.end(data);
    });
  });
}

function attachWebSocketServer(server, handlers) {
  server.on("upgrade", (req, socket) => {
    if (req.url !== "/ws") {
      socket.destroy();
      return;
    }

    const key = req.headers["sec-websocket-key"];
    if (!key) {
      socket.destroy();
      return;
    }

    const accept = crypto
      .createHash("sha1")
      .update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
      .digest("base64");

    socket.write([
      "HTTP/1.1 101 Switching Protocols",
      "Upgrade: websocket",
      "Connection: Upgrade",
      `Sec-WebSocket-Accept: ${accept}`,
      "",
      "",
    ].join("\r\n"));

    const id = crypto.randomUUID();
    handlers.onConnect(id, socket);

    socket.on("data", (buffer) => {
      for (const message of decodeFrames(buffer)) {
        Promise.resolve(handlers.onMessage(id, message)).catch(() => socket.destroy());
      }
    });

    socket.on("close", () => handlers.onClose(id));
    socket.on("error", () => handlers.onClose(id));
  });
}

function broadcast(clients, payload) {
  const data = JSON.stringify(payload);
  for (const client of clients.values()) {
    send(client.socket, data);
  }
}

function send(socket, payload) {
  const data = typeof payload === "string" ? payload : JSON.stringify(payload);
  const body = Buffer.from(data);
  const header = body.length < 126
    ? Buffer.from([0x81, body.length])
    : Buffer.from([0x81, 126, body.length >> 8, body.length & 0xff]);
  socket.write(Buffer.concat([header, body]));
}

function decodeFrames(buffer) {
  const messages = [];
  let offset = 0;

  while (offset + 2 <= buffer.length) {
    const first = buffer[offset++];
    const second = buffer[offset++];
    const opcode = first & 0x0f;
    const masked = Boolean(second & 0x80);
    let length = second & 0x7f;

    if (length === 126) {
      if (offset + 2 > buffer.length) break;
      length = buffer.readUInt16BE(offset);
      offset += 2;
    } else if (length === 127) {
      break;
    }

    let mask;
    if (masked) {
      if (offset + 4 > buffer.length) break;
      mask = buffer.subarray(offset, offset + 4);
      offset += 4;
    }

    if (offset + length > buffer.length) break;
    const payload = buffer.subarray(offset, offset + length);
    offset += length;

    if (opcode === 0x8) break;
    if (opcode !== 0x1) continue;

    const unmasked = Buffer.alloc(length);
    for (let i = 0; i < length; i += 1) {
      unmasked[i] = masked ? payload[i] ^ mask[i % 4] : payload[i];
    }
    messages.push(unmasked.toString("utf8"));
  }

  return messages;
}

module.exports = {
  createStaticServer,
  attachWebSocketServer,
  broadcast,
  send,
};
