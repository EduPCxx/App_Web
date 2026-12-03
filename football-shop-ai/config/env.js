const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const numberFromEnv = (name, fallback) => {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

module.exports = {
  port: numberFromEnv('PORT', 3001),
  groqApiKey: process.env.GROQ_API_KEY || '',
  groqModel: process.env.GROQ_MODEL || '',
  catalogApiUrl: (process.env.CATALOG_API_URL || 'http://localhost:3002/api').replace(/\/$/, ''),
  allowedOrigins: (process.env.ALLOWED_ORIGINS || 'http://localhost:4200')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  maxHistoryMessages: numberFromEnv('AI_MAX_HISTORY_MESSAGES', 10),
  temperature: Number.isFinite(Number(process.env.AI_TEMPERATURE))
    ? Number(process.env.AI_TEMPERATURE)
    : 0.3,
  maxTokens: numberFromEnv('AI_MAX_TOKENS', 600),
  timeoutMs: numberFromEnv('AI_TIMEOUT_MS', 30000)
};
