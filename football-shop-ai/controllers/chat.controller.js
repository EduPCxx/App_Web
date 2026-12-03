const chatService = require('../services/chat.service');

const chat = async (req, res, next) => {
  try {
    const data = await chatService.chat(req.body);
    res.status(200).json({ success: true, data, message: 'OK' });
  } catch (error) {
    next(error);
  }
};

const stream = async (req, res, next) => {
  const controller = new AbortController();
  req.on('aborted', () => controller.abort());
  res.on('close', () => {
    if (!res.writableEnded) controller.abort();
  });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  try {
    const result = await chatService.streamChat(req.body, (token) => {
      if (!controller.signal.aborted && !res.writableEnded) res.write(`event: token\ndata: ${JSON.stringify({ token })}\n\n`);
    }, controller.signal);
    if (!controller.signal.aborted && result) {
      res.write(`event: done\ndata: ${JSON.stringify(result)}\n\n`);
    }
  } catch (error) {
    if (!controller.signal.aborted) {
      res.write(`event: error\ndata: ${JSON.stringify({
        code: error.code || 'INTERNAL_ERROR',
        message: error.message
      })}\n\n`);
    }
  } finally {
    if (!res.writableEnded) res.end();
  }
};

module.exports = { chat, stream };
