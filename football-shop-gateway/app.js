const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const config = require('./config/env');
const healthRoutes = require('./routes/health.routes');
const requestId = require('./utils/requestId');
const { forward } = require('./services/proxy.service');

const app = express();
const logger = (entry) => {
  if (config.nodeEnv !== 'test') process.stdout.write(`${JSON.stringify(entry)}\n`);
};

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({
  origin: config.allowedOrigins,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(requestId);
app.use((req, res, next) => {
  const startedAt = Date.now();
  res.on('finish', () => {
    if (req.path === '/health' || !req.path.startsWith('/api/')) {
      logger({
        requestId: req.requestId,
        method: req.method,
        path: req.path,
        destination: 'gateway',
        status: res.statusCode,
        latencyMs: Date.now() - startedAt
      });
    }
  });
  next();
});

app.use('/health', healthRoutes);
app.use((req, res, next) => {
  const destination = req.path === '/api/ai' || req.path.startsWith('/api/ai/')
    ? config.aiServiceUrl
    : req.path === '/api' || req.path.startsWith('/api/') ||
      req.path === '/api-docs' || req.path.startsWith('/api-docs/')
      ? config.catalogServiceUrl
      : null;

  if (!destination) {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Ruta no encontrada' }
    });
    return;
  }

  forward(req, res, {
    baseUrl: destination,
    timeoutMs: config.proxyTimeoutMs,
    maxBodyBytes: config.maxBodyBytes,
    logger,
    requestId: req.requestId
  });
});

module.exports = app;
