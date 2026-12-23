import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import net from "node:net";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { request, LocalUploadError } = require("../electron/transport.cjs");
const { slipHtml } = require("../electron/opd-print.cjs");
test("terminal transport times out while a peer stalls the TLS handshake", { timeout: 2000 }, async () => {
  const sockets = new Set();
  const server = net.createServer(socket => {
    sockets.add(socket);
    socket.once("close", () => sockets.delete(socket));
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  try {
    await assert.rejects(
      request(`https://127.0.0.1:${server.address().port}/ca.crt`, {
        bootstrap: true,
        timeoutMs: 100,
      }),
      { message: "Server connection timed out" },
    );
  } finally {
    for (const socket of sockets) socket.destroy();
    await new Promise(resolve => server.close(resolve));
  }
});
test("patient-file transport sends multipart metadata and binary bytes without JSON encoding the file", async () => {
  const bytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0xff]);
  let received;
  const server = http.createServer((req, res) => {
    const parts = [];
    req.on("data", (chunk) => parts.push(chunk));
    req.on("end", () => {
      received = { headers: req.headers, body: Buffer.concat(parts) };
      res.writeHead(201, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ data: { document_id: 1 } }));
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    await request(`http://127.0.0.1:${server.address().port}/upload`, {
      method: "POST",
      headers: { "Idempotency-Key": "one-file-action" },
      body: {
        __multipart: [
          { name: "doc_type", value: "Photo" },
          { name: "file", filename: "demo.png", type: "image/png", bytes },
        ],
      },
    });
    assert.match(
      received.headers["content-type"],
      /^multipart\/form-data; boundary=/,
    );
    assert.equal(received.headers["idempotency-key"], "one-file-action");
    assert(received.body.includes(bytes));
    assert.match(
      received.body.toString("latin1"),
      /name="doc_type"\r\n\r\nPhoto\r\n/,
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
test("OPD printing preserves server text as escaped text and isolates SVG as image data", () => {
  const html = slipHtml(
    {
      paper_width_mm: 80,
      text: 'OPD-TEST\n<script>alert("patient")</script>',
      barcode_svg: '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
      qr_svg: null,
    },
    "",
  );
  assert(!html.includes("<script>"));
  assert(html.includes("&lt;script&gt;"));
  assert(html.includes("width:74mm"));
  assert(html.includes("data:image/svg+xml;base64,"));
  assert.throws(
    () => slipHtml({ paper_width_mm: 80, text: null }, ""),
    /did not provide/,
  );
});

test("ICD code files are accepted only on the exact release upload path", async () => {
  const seen = [];
  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on("data", chunk => chunks.push(chunk));
    req.on("end", () => { seen.push(Buffer.concat(chunks).toString()); res.end("{}"); });
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const upload = filename => ({method:"POST",body:{__multipart:[{name:"file",filename,type:"text/csv",bytes:Buffer.from("code,title\nX,Example") }]}});
  try {
    await request(base + "/api/v1/icd/releases", upload("codes.csv"));
    assert.match(seen[0], /Content-Type: text\/csv/);
    await assert.rejects(request(base + "/api/v1/icd/releases", upload("codes.pdf")), LocalUploadError);
    await assert.rejects(request(base + "/api/v1/icd/releases?other=1", upload("codes.csv")), LocalUploadError);
    await assert.rejects(request(base + "/api/v1/patients/1/documents", upload("codes.csv")), LocalUploadError);
    assert.equal(seen.length, 1);
  } finally { await new Promise(resolve => server.close(resolve)); }
});

test("local invalid multipart and terminal size refusals send zero HTTP requests", async () => {
  let received = 0;
  const server = http.createServer((req, res) => {
    received++;
    res.end();
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    for (const part of [
      { name: "bad field", value: "invalid" },
      {
        name: "file",
        filename: "wrong.txt",
        type: "text/plain",
        bytes: Buffer.from("DEMO"),
      },
      {
        name: "file",
        filename: "too-big.pdf",
        type: "application/pdf",
        bytes: Buffer.alloc(32 * 1024 * 1024),
      },
    ]) {
      await assert.rejects(
        request(`http://127.0.0.1:${server.address().port}/upload`, {
          method: "POST",
          body: { __multipart: [part] },
        }),
        (error) => error instanceof LocalUploadError,
      );
      assert.equal(received, 0);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
