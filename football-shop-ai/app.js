const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { rateLimit } = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const env = require('./config/env');
const swaggerSpec = require('./config/swagger');
const chatRoutes = require('./routes/chat.routes');
const { notFoundHandler, errorHandler } = require('./middlewares/error.middleware');

const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({
  origin: env.allowedOrigins,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type']
}));
app.use(express.json({ limit: '32kb' }));

app.use(rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => res.status(429).json({
    success: false,
    error: { code: 'RATE_LIMITED', message: 'Has superado el límite de solicitudes. Inténtalo de nuevo en unos minutos.' }
  })
}));

app.get('/health', (req, res) => res.json({
  success: true,
  data: { status: 'ok', groqApiKeyConfigured: Boolean(env.groqApiKey) },
  message: 'OK'
}));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api/ai', chatRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
