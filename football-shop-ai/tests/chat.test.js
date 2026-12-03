const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../app');
const catalogClient = require('../clients/catalog.client');
const groqClient = require('../clients/groq.client');
const chatService = require('../services/chat.service');

test('400 devuelve el formato de validación acordado', async () => {
  const response = await request(app).post('/api/ai/chat').send({ productId: '', messages: [] });
  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
  assert.equal(response.body.error.code, 'VALIDATION_ERROR');
});

test('404 devuelve el formato de producto inexistente', async () => {
  const original = catalogClient.getProductById;
  catalogClient.getProductById = async () => {
    const AppError = require('../utils/AppError');
    throw new AppError('Producto no encontrado', 404, 'NOT_FOUND');
  };
  const response = await request(app).post('/api/ai/chat').send({
    productId: 'no-existe',
    messages: [{ role: 'user', content: 'Hola' }]
  });
  catalogClient.getProductById = original;
  assert.equal(response.status, 404);
  assert.equal(response.body.error.code, 'NOT_FOUND');
});

test('chat recorta el historial conservando el mensaje más reciente', () => {
  const messages = Array.from({ length: 12 }, (_, index) => ({
    role: 'user',
    content: `Mensaje ${index + 1}`
  }));
  const trimmed = chatService.trimHistory(messages);
  assert.equal(trimmed.length, 10);
  assert.equal(trimmed[0].content, 'Mensaje 3');
});

test('502 se mapea desde un error del proveedor', async () => {
  catalogClient.getProductById = async () => ({ name: 'Camiseta', variants: [] });
  const original = groqClient.getClient;
  groqClient.getClient = () => ({
    chat: {
      completions: {
        create: async () => { throw new Error('proveedor caído'); }
      }
    }
  });
  const response = await request(app).post('/api/ai/chat').send({
    productId: 'producto-1',
    messages: [{ role: 'user', content: '¿Cuánto cuesta?' }]
  });
  groqClient.getClient = original;
  assert.equal(response.status, 502);
  assert.equal(response.body.error.code, 'GROQ_ERROR');
});
