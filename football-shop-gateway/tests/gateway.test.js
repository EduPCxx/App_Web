const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.CATALOG_SERVICE_URL = 'http://localhost:3002';
process.env.AI_SERVICE_URL = 'http://localhost:3001';
process.env.ALLOWED_ORIGINS = 'http://localhost:4200';
process.env.NODE_ENV = 'test';

const config = require('../config/env');
const app = require('../app');

const listen = (server) => new Promise((resolve) => {
  server.listen(0, '127.0.0.1', () => resolve(server.address().port));
});

const close = (server) => new Promise((resolve) => server.close(resolve));

test('proxy preserves method, query, request body, status and response headers', async () => {
  const upstream = http.createServer((req, res) => {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      res.writeHead(201, {
        'content-type': 'application/json',
        'x-upstream-marker': 'preserved',
        'access-control-allow-origin': '*'
      });
      res.end(JSON.stringify({ method: req.method, url: req.url, body }));
    });
  });
  const upstreamPort = await listen(upstream);
  const originalUrl = config.catalogServiceUrl;
  config.catalogServiceUrl = `http://127.0.0.1:${upstreamPort}`;

  const gateway = http.createServer(app);
  const gatewayPort = await listen(gateway);
  try {
    const response = await fetch(`http://127.0.0.1:${gatewayPort}/api/products?search=boots`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'http://localhost:4200'
      },
      body: JSON.stringify({ name: 'Boots' })
    });
    assert.equal(response.status, 201);
    assert.equal(response.headers.get('x-upstream-marker'), 'preserved');
    assert.equal(response.headers.get('access-control-allow-origin'), 'http://localhost:4200');
    assert.ok(response.headers.get('x-request-id'));
    assert.deepEqual(await response.json(), {
      method: 'POST',
      url: '/api/products?search=boots',
      body: '{"name":"Boots"}'
    });
  } finally {
    config.catalogServiceUrl = originalUrl;
    await close(gateway);
    await close(upstream);
  }
});

test('proxy streams SSE chunks as they arrive', async () => {
  const upstream = http.createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    res.write('event: token\ndata: {"token":"Hola"}\n\n');
    setTimeout(() => res.end('event: done\ndata: {}\n\n'), 150);
  });
  const upstreamPort = await listen(upstream);
  const originalUrl = config.aiServiceUrl;
  config.aiServiceUrl = `http://127.0.0.1:${upstreamPort}`;

  const gateway = http.createServer(app);
  const gatewayPort = await listen(gateway);
  try {
    const response = await fetch(`http://127.0.0.1:${gatewayPort}/api/ai/chat/stream`, { method: 'POST' });
    assert.equal(response.headers.get('content-type'), 'text/event-stream');
    const reader = response.body.getReader();
    const firstChunk = await reader.read();
    assert.match(new TextDecoder().decode(firstChunk.value), /event: token/);
    let remaining = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      remaining += new TextDecoder().decode(value);
    }
    assert.match(remaining, /event: done/);
  } finally {
    config.aiServiceUrl = originalUrl;
    await close(gateway);
    await close(upstream);
  }
});

test('upstream connection failures return the gateway error contract', async () => {
  const closedServer = http.createServer();
  const port = await listen(closedServer);
  await close(closedServer);
  const originalUrl = config.catalogServiceUrl;
  config.catalogServiceUrl = `http://127.0.0.1:${port}`;

  const gateway = http.createServer(app);
  const gatewayPort = await listen(gateway);
  try {
    const response = await fetch(`http://127.0.0.1:${gatewayPort}/api/products`);
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), {
      success: false,
      error: {
        code: 'UPSTREAM_UNAVAILABLE',
        message: 'El servicio no está disponible temporalmente'
      }
    });
  } finally {
    config.catalogServiceUrl = originalUrl;
    await close(gateway);
  }
});

test('upstream inactivity returns 504', async () => {
  const upstream = http.createServer(() => {});
  const upstreamPort = await listen(upstream);
  const originalUrl = config.catalogServiceUrl;
  const originalTimeout = config.proxyTimeoutMs;
  config.catalogServiceUrl = `http://127.0.0.1:${upstreamPort}`;
  config.proxyTimeoutMs = 30;

  const gateway = http.createServer(app);
  const gatewayPort = await listen(gateway);
  try {
    const response = await fetch(`http://127.0.0.1:${gatewayPort}/api/products`);
    assert.equal(response.status, 504);
    assert.equal((await response.json()).error.code, 'UPSTREAM_TIMEOUT');
  } finally {
    config.catalogServiceUrl = originalUrl;
    config.proxyTimeoutMs = originalTimeout;
    upstream.closeAllConnections();
    await close(gateway);
    await close(upstream);
  }
});
