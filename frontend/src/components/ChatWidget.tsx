/**
 * The company's AI assistant, as a floating chat.
 *
 * Replies stream in word by word. With a backend configured they come from
 * the FastAPI /api/chat endpoint (Groq LLM grounded in the site content);
 * otherwise from the in-browser fallback. When a visitor shows buying
 * interest, the assistant offers a one-tap quote request that opens the
 * contact form with the right service already chosen.
 */
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { streamChat, type ChatMessage } from '../lib/api';
import { COMPANY, getDivision, type DivisionId } from '../lib/content';
import { useRouter } from '../lib/router';
import { Close, Send, Spark } from './Icons';

const SUGGESTIONS = ['What do you offer?', 'Media packages', 'I need a website', 'Can you add AI to my business?'];
const WELCOME = `Hi! I'm the ${COMPANY.nameIsPlaceholder ? 'team' : COMPANY.name} assistant. Ask me about our tech, media and event services, packages or how we work.`;
const MAX_HISTORY = 10;

/** Other parts of the site can open the chat with window.dispatchEvent(new Event('open-assistant')). */
export const OPEN_ASSISTANT_EVENT = 'open-assistant';

export function ChatWidget() {
  const { navigate } = useRouter();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<string>('');
  const [offer, setOffer] = useState<DivisionId | 'any' | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_ASSISTANT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_ASSISTANT_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // Keep the newest message in view.
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy, offer]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const send = useCallback(
    async (text: string) => {
      const content = text.trim().slice(0, 800);
      if (!content || busy) return;
      setInput('');
      setOffer(null);
      const history: ChatMessage[] = [...messages, { role: 'user', content }];
      setMessages([...history, { role: 'assistant', content: '' }]);
      setBusy(true);
      const controller = new AbortController();
      abortRef.current = controller;

      const append = (chunk: string) =>
        setMessages((prev) => {
          const next = prev.slice();
          const last = next[next.length - 1];
          next[next.length - 1] = { ...last, content: last.content + chunk };
          return next;
        });

      try {
        await streamChat(
          history.slice(-MAX_HISTORY),
          (e) => {
            if (e.type === 'meta') {
              setMode(e.mode);
              if (e.suggest_quote) setOffer((e.division as DivisionId) || 'any');
            } else if (e.type === 'token') {
              append(e.text);
            } else if (e.type === 'error') {
              append(e.message);
            }
          },
          controller.signal,
        );
      } catch {
        append('Sorry, something went wrong. Please try again, or use the contact page.');
      } finally {
        setBusy(false);
      }
    },
    [busy, messages],
  );

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send(input);
  };

  const requestQuote = () => {
    const service = offer && offer !== 'any' ? `service=${offer}&` : '';
    const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';
    setOpen(false);
    navigate(`/contact?${service}from=assistant&note=${encodeURIComponent(lastUser.slice(0, 300))}`);
  };

  const showTyping = busy && messages[messages.length - 1]?.content === '';

  if (!open) {
    return (
      <button type="button" className="chat-launcher" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <span className="pulse" aria-hidden="true">
          <Spark size={20} />
        </span>
        <span className="chat-launcher-label">
          Ask our AI<span className="label-long"> assistant</span>
        </span>
      </button>
    );
  }

  return (
    <section className="chat-panel" role="dialog" aria-modal="false" aria-label="Chat with our assistant">
      <header className="chat-head">
        <span className="chat-avatar" aria-hidden="true">
          <Spark size={20} />
        </span>
        <div className="who">
          <strong>Assistant</strong>
          <small>{mode === 'ai' ? 'AI answers from our services and prices' : 'Answers from our services and prices'}</small>
        </div>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close chat">
          <Close />
        </button>
      </header>

      <div className="chat-log" ref={logRef} aria-live="polite" data-lenis-prevent>
        <p className="msg msg--bot">{WELCOME}</p>
        {messages.length === 0 && (
          <div className="chat-suggest">
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" onClick={() => void send(s)}>
                {s}
              </button>
            ))}
          </div>
        )}
        {messages.map((m, i) =>
          m.content || m.role === 'user' ? (
            <p key={i} className={`msg ${m.role === 'user' ? 'msg--user' : 'msg--bot'}`}>
              {m.content}
            </p>
          ) : null,
        )}
        {showTyping && (
          <p className="msg msg--bot msg--typing" aria-label="Assistant is typing">
            <span />
            <span />
            <span />
          </p>
        )}
        {offer && !busy && (
          <div className="chat-action">
            <span>
              Want a clear price{offer !== 'any' ? ` for ${getDivision(offer).name}` : ''}? Send your details and the team replies within one working day.
            </span>
            <button type="button" className="btn btn--sm" onClick={requestQuote}>
              Request a quote
            </button>
          </div>
        )}
      </div>

      <div>
        <form className="chat-form" onSubmit={onSubmit}>
          <label htmlFor="chat-input" className="sr-only">
            Your message
          </label>
          <input
            id="chat-input"
            ref={inputRef}
            className="input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about services, prices, dates…"
            autoComplete="off"
            maxLength={800}
          />
          <button type="submit" disabled={busy || !input.trim()} aria-label="Send">
            <Send />
          </button>
        </form>
        <p className="chat-note">The assistant can make mistakes. Prices and dates are confirmed by the team.</p>
      </div>
    </section>
  );
}
