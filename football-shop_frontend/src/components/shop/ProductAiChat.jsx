import { useEffect, useRef, useState } from 'react';
import { FiSend, FiSquare, FiTrash2 } from 'react-icons/fi';
import { API_URL } from '@/config/env';
import { Button } from '@/components/ui/button';

const suggestions = [
  '¿Qué tallas hay?',
  '¿Cuánto cuesta?',
  '¿Es original?',
  '¿Qué variantes están disponibles?'
];

export default function ProductAiChat({ productId, productName }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [status, setStatus] = useState('empty');
  const [error, setError] = useState('');
  const abortRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, status]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const clearConversation = () => {
    abortRef.current?.abort();
    setMessages([]);
    setInput('');
    setError('');
    setStatus('empty');
  };

  const sendMessage = async (overrideText) => {
    const content = (overrideText ?? input).trim();
    if (!content || status === 'streaming' || status === 'loading') return;

    const nextMessages = [
      ...messages,
      { role: 'user', content }
    ];
    setMessages([...nextMessages, { role: 'assistant', content: '' }]);
    setInput('');
    setError('');
    setStatus('loading');

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch(`${API_URL}/ai/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, messages: nextMessages }),
        signal: controller.signal
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error?.message || 'No se pudo contactar con el asistente.');
      }
      if (!response.body) throw new Error('El asistente no admite streaming en este navegador.');

      setStatus('streaming');
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split('\n\n');
        buffer = parts.pop() || '';

        for (const part of parts) {
          const eventLine = part.split('\n').find((line) => line.startsWith('event:'));
          const dataLine = part.split('\n').find((line) => line.startsWith('data:'));
          if (!eventLine || !dataLine) continue;
          const event = eventLine.slice(6).trim();
          const data = JSON.parse(dataLine.slice(5).trim());
          if (event === 'token') {
            setMessages((current) => {
              const updated = [...current];
              const last = updated.length - 1;
              updated[last] = { role: 'assistant', content: `${updated[last].content}${data.token}` };
              return updated;
            });
          }
          if (event === 'error') throw new Error(data.message || 'El asistente encontró un error.');
          if (event === 'done') setStatus('idle');
        }
      }
      setStatus('idle');
    } catch (caught) {
      if (caught.name === 'AbortError') {
        setStatus('idle');
      } else {
        setError(caught.message || 'El servicio de IA no está disponible.');
        setStatus('error');
      }
    } finally {
      abortRef.current = null;
    }
  };

  const stopStreaming = () => abortRef.current?.abort();

  return (
    <aside className="mt-8 rounded-3xl border border-white/10 bg-[#151516] p-5" aria-label={`Chat sobre ${productName}`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[hsl(var(--gold))]">Asistente IA</p>
          <h2 className="mt-1 text-lg font-bold">Pregúntame sobre este producto</h2>
        </div>
        <Button variant="ghost" size="icon" onClick={clearConversation} aria-label="Limpiar conversación" disabled={!messages.length}>
          <FiTrash2 aria-hidden="true" />
        </Button>
      </div>

      <div className="mt-4 max-h-72 min-h-24 overflow-y-auto rounded-2xl border border-white/10 bg-black/20 p-3" aria-live="polite">
        {!messages.length && (
          <div>
            <p className="mb-3 text-sm text-white/55">Puedes probar con una pregunta sugerida:</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => sendMessage(suggestion)}
                  className="rounded-full border border-white/10 px-3 py-2 text-sm text-white/75 hover:border-[hsl(var(--gold))]/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--gold))]"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message, index) => (
          <div key={`${message.role}-${index}`} className={`mb-3 flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-6 ${
              message.role === 'user'
                ? 'bg-[hsl(var(--gold))] text-[#111111]'
                : 'border border-white/10 bg-white/5 text-white/85'
            }`}>
              {message.content || (status === 'loading' ? 'Pensando…' : '')}
              {message.role === 'assistant' && status === 'streaming' && index === messages.length - 1 && (
                <span className="ml-1 inline-block animate-pulse" aria-hidden="true">▌</span>
              )}
            </div>
          </div>
        ))}
        {error && (
          <div className="mt-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-200">
            <p>{error}</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => sendMessage(messages[messages.length - 2]?.content)}>
              Reintentar
            </Button>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="mt-3 flex gap-2">
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              sendMessage();
            }
          }}
          rows={2}
          maxLength={1200}
          placeholder="Escribe tu pregunta…"
          aria-label="Mensaje para el asistente"
          className="min-h-12 flex-1 resize-none rounded-xl border border-white/10 bg-[#0b0b0c] px-3 py-2 text-sm text-white placeholder:text-white/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--gold))]"
        />
        {status === 'streaming' || status === 'loading' ? (
          <Button size="icon" variant="secondary" onClick={stopStreaming} aria-label="Detener respuesta">
            <FiSquare aria-hidden="true" />
          </Button>
        ) : (
          <Button size="icon" onClick={() => sendMessage()} aria-label="Enviar mensaje" disabled={!input.trim()}>
            <FiSend aria-hidden="true" />
          </Button>
        )}
      </div>
    </aside>
  );
}
