const MAX_MESSAGE_LENGTH = 1200;
const MAX_REQUEST_LENGTH = 5000;

const sanitizeText = (value) => String(value)
  .replace(/[\u0000-\u001f\u007f]/g, ' ')
  .replace(/\r/g, '')
  .replace(/[<>{}]/g, '')
  .replace(/\s+/g, ' ')
  .trim()
  .slice(0, MAX_MESSAGE_LENGTH);

const sanitizeMessages = (messages = []) => messages.map((message) => ({
  role: message.role,
  content: sanitizeText(message.content)
}));

module.exports = { sanitizeText, sanitizeMessages, MAX_MESSAGE_LENGTH, MAX_REQUEST_LENGTH };
