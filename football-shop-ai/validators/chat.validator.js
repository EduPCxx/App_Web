const { z } = require('zod');
const { MAX_MESSAGE_LENGTH, MAX_REQUEST_LENGTH } = require('../utils/sanitize');

const chatSchema = z.object({
  productId: z.string().trim().min(1, 'El identificador del producto es obligatorio').max(100),
  messages: z.array(z.object({
    role: z.enum(['user', 'assistant'], {
      errorMap: () => ({ message: 'El rol debe ser user o assistant' })
    }),
    content: z.string().min(1, 'El mensaje no puede estar vacío').max(MAX_REQUEST_LENGTH)
  })).min(1, 'Debes enviar al menos un mensaje').max(30)
}).strict();

module.exports = { chatSchema };
