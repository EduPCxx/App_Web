const healthService = require('../services/health.service');
const config = require('../config/env');

const health = async (req, res) => {
  const data = await healthService.getHealth(config);
  res.status(data.status === 'ok' ? 200 : 503).json({ success: true, data });
};

module.exports = { health };
