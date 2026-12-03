const http = require('node:http');
const https = require('node:https');
const { sendProxyError } = require('../utils/proxyError');

const HOP_BY_HOP_HEADERS = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'host'
]);
const UPSTREAM_CORS_HEADERS = new Set([
  'access-control-allow-origin',
  'access-control-allow-credentials',
  'access-control-allow-methods',
  'access-control-allow-headers',
  'access-control-expose-headers',
  'access-control-max-age'
]);

const getHeaders = (headers) => Object.fromEntries(
  Object.entries(headers).filter(([name]) => !HOP_BY_HOP_HEADERS.has(name.toLowerCase()))
);
const getResponseHeaders = (headers) => Object.fromEntries(
  Object.entries(headers).filter(([name]) =>
    !HOP_BY_HOP_HEADERS.has(name.toLowerCase()) &&
    !UPSTREAM_CORS_HEADERS.has(name.toLowerCase())
  )
);

const forward = (req, res, { baseUrl, timeoutMs, maxBodyBytes, logger, requestId }) => {
  let target;
  try {
    target = new URL(req.originalUrl, `${baseUrl}/`);
  } catch {
    sendProxyError(res, 502, 'UPSTREAM_UNAVAILABLE');
    return;
  }

  const client = target.protocol === 'https:' ? https : http;
  const headers = getHeaders(req.headers);
  headers['x-request-id'] = requestId;
  const startedAt = Date.now();
  let bodyBytes = 0;
  let timedOut = false;
  let bodyTooLarge = false;

  const upstreamRequest = client.request(target, {
    method: req.method,
    headers
  }, (upstreamResponse) => {
    res.statusCode = upstreamResponse.statusCode || 502;
    for (const [name, value] of Object.entries(getResponseHeaders(upstreamResponse.headers))) {
      if (value !== undefined) res.setHeader(name, value);
    }
    upstreamResponse.on('end', () => {
      logger({
        requestId,
        method: req.method,
        path: req.path,
        destination: target.origin,
        status: res.statusCode,
        latencyMs: Date.now() - startedAt
      });
    });
    upstreamResponse.on('error', () => res.destroy());
    upstreamResponse.pipe(res);
  });

  upstreamRequest.setTimeout(timeoutMs, () => {
    timedOut = true;
    upstreamRequest.destroy(new Error('UPSTREAM_TIMEOUT'));
  });
  upstreamRequest.on('error', (error) => {
    if (bodyTooLarge) return;
    const timeout = timedOut || error.message === 'UPSTREAM_TIMEOUT';
    logger({
      requestId,
      method: req.method,
      path: req.path,
      destination: target.origin,
      status: timeout ? 504 : 502,
      latencyMs: Date.now() - startedAt
    });
    sendProxyError(res, timeout ? 504 : 502, timeout ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_UNAVAILABLE');
  });
  res.on('close', () => {
    if (!res.writableEnded) upstreamRequest.destroy();
  });
  req.on('data', (chunk) => {
    bodyBytes += chunk.length;
    if (bodyBytes > maxBodyBytes && !bodyTooLarge) {
      bodyTooLarge = true;
      req.unpipe(upstreamRequest);
      req.pause();
      upstreamRequest.destroy();
      if (!res.headersSent) {
        res.status(413).json({
          success: false,
          error: { code: 'BODY_TOO_LARGE', message: 'El cuerpo de la petición supera el límite permitido' }
        });
      }
    }
  });
  const contentLength = Number(req.headers['content-length'] || 0);
  if (contentLength > maxBodyBytes) {
    bodyTooLarge = true;
    upstreamRequest.destroy();
    res.status(413).json({
      success: false,
      error: { code: 'BODY_TOO_LARGE', message: 'El cuerpo de la petición supera el límite permitido' }
    });
    return;
  }
  req.pipe(upstreamRequest);
};

module.exports = { forward };
