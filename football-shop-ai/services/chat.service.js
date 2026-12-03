const env = require('../config/env');
const catalogClient = require('../clients/catalog.client');
const groqClient = require('../clients/groq.client');
const { buildSystemPrompt } = require('../prompts/system.prompt');
const { sanitizeMessages } = require('../utils/sanitize');

const trimHistory = (messages) => {
  const clean = sanitizeMessages(messages).filter((message) => message.content);
  return clean.slice(-env.maxHistoryMessages);
};

const buildMessages = (product, messages) => [
  { role: 'system', content: buildSystemPrompt(product) },
  ...trimHistory(messages)
];

const chat = async (input) => {
  const product = await catalogClient.getProductById(input.productId);
  const messages = buildMessages(product, input.messages);
  try {
    const completion = await groqClient.getClient().chat.completions.create({
      model: env.groqModel,
      messages,
      temperature: env.temperature,
      max_tokens: env.maxTokens
    });
    return {
      reply: completion.choices?.[0]?.message?.content || '',
      model: completion.model || env.groqModel,
      usage: {
        promptTokens: completion.usage?.prompt_tokens || 0,
        completionTokens: completion.usage?.completion_tokens || 0
      }
    };
  } catch (error) {
    throw groqClient.mapProviderError(error);
  }
};

const streamChat = async (input, onToken, signal) => {
  const product = await catalogClient.getProductById(input.productId);
  const messages = buildMessages(product, input.messages);
  try {
    const stream = await groqClient.getClient().chat.completions.create({
      model: env.groqModel,
      messages,
      temperature: env.temperature,
      max_tokens: env.maxTokens,
      stream: true
    }, { signal });

    let reply = '';
    for await (const chunk of stream) {
      if (signal.aborted) break;
      const token = chunk.choices?.[0]?.delta?.content || '';
      if (token) {
        reply += token;
        onToken(token);
      }
    }
    return { reply, model: env.groqModel, usage: { promptTokens: 0, completionTokens: 0 } };
  } catch (error) {
    if (signal.aborted) return null;
    throw groqClient.mapProviderError(error);
  }
};

module.exports = { chat, streamChat, trimHistory, buildMessages };
