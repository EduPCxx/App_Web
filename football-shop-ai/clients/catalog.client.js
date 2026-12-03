const env = require('../config/env');
const AppError = require('../utils/AppError');

const request = async (url, options, timeoutMs) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

const getProductById = async (productId) => {
  const url = `${env.catalogApiUrl}/products/${encodeURIComponent(productId)}`;
  let lastError;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await request(url, { headers: { Accept: 'application/json' } }, env.timeoutMs);
      if (response.status === 404) throw new AppError('Producto no encontrado', 404, 'NOT_FOUND');
      if (!response.ok) {
        const transient = response.status >= 500;
        if (!transient) throw new AppError('Error al consultar el catálogo', 502, 'CATALOG_ERROR');
      } else {
        const body = await response.json();
        return body.data;
      }
    } catch (error) {
      if (error instanceof AppError) throw error;
      lastError = error;
    }
  }
  throw new AppError('El catálogo no respondió a tiempo', lastError?.name === 'AbortError' ? 504 : 502,
    lastError?.name === 'AbortError' ? 'CATALOG_TIMEOUT' : 'CATALOG_ERROR');
};

module.exports = { getProductById };
