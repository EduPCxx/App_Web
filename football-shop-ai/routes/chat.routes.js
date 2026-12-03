const express = require('express');
const controller = require('../controllers/chat.controller');
const validate = require('../middlewares/validate');
const { chatSchema } = require('../validators/chat.validator');

const router = express.Router();

/**
 * @swagger
 * /api/ai/chat:
 *   post:
 *     summary: Obtener una respuesta del asistente
 */
router.post('/chat', validate(chatSchema), controller.chat);
router.post('/chat/stream', validate(chatSchema), controller.stream);

module.exports = router;
