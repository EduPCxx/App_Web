const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const requiredUrl = (name) => {
  const value = process.env[name];
  if (!value) throw new Error(`Falta configurar ${name} en football-shop-gateway/.env`);

  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} debe ser una URL HTTP o HTTPS válida`);
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error(`${name} debe usar HTTP o HTTPS`);
  }
  return value.replace(/\/$/, '');
};

const positiveInteger = (name, fallback) => {
  const value = Number(process.env[name] || fallback);
  if (!Number.isInteger(value) || value <= 0) throw new Error(`${name} debe ser un entero positivo`);
  return value;
};

const port = positiveInteger('PORT', 3000);
if (port > 65535) throw new Error('PORT debe estar entre 1 y 65535');

module.exports = {
  port,
  nodeEnv: process.env.NODE_ENV || 'development',
  catalogServiceUrl: requiredUrl('CATALOG_SERVICE_URL'),
  aiServiceUrl: requiredUrl('AI_SERVICE_URL'),
  allowedOrigins: (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  proxyTimeoutMs: positiveInteger('PROXY_TIMEOUT_MS', 15000),
  maxBodyBytes: positiveInteger('PROXY_MAX_BODY_BYTES', 1048576)
};
