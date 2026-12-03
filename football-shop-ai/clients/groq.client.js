const Groq = require('groq-sdk');
const env = require('../config/env');
const AppError = require('../utils/AppError');

let instance = null;
const getClient = () => {
  if (!env.groqApiKey) throw new AppError('El servicio de IA no tiene configurada la clave de Groq', 500, 'AI_NOT_CONFIGURED');
  if (!env.groqModel) throw new AppError('No se ha configurado el modelo de Groq', 500, 'AI_MODEL_NOT_CONFIGURED');
  if (!instance) instance = new Groq({ apiKey: env.groqApiKey, timeout: env.timeoutMs });
  return instance;
};

const mapProviderError = (error) => {
  if (error?.name === 'AbortError' || error?.code === 'ETIMEDOUT' || error?.status === 408 || error?.status === 504) {
    return new AppError('El proveedor de IA tardó demasiado en responder', 504, 'GROQ_TIMEOUT');
  }
  return new AppError('Error al comunicarse con el proveedor de IA', 502, 'GROQ_ERROR');
};

module.exports = { getClient, mapProviderError };
