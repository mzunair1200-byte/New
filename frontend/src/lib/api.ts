/**
 * Calls to the FastAPI backend (see /backend).
 *
 * VITE_API_URL points at the backend. When it is empty, or the backend can't
 * be reached, the site keeps working: the contact form hands off to WhatsApp
 * or email, and the assistant answers from the site's own content locally.
 */
import { localAssistantStream } from './assistantLocal';

export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export const hasApi = API_URL.length > 0;

export interface EnquiryPayload {
  name: string;
  email: string;
  phone: string;
  service: string;
  package: string;
  event_date: string;
  budget: string;
  message: string;
  source: 'contact_form' | 'assistant';
  /** Honeypot field: real people never fill it in. */
  website: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

export async function submitEnquiry(payload: EnquiryPayload): Promise<{ id: string; message: string }> {
  const res = await fetch(`${API_URL}/api/enquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // FastAPI validation errors come back as { detail: [{ loc: [...], msg }] }.
    const fields: Record<string, string> = {};
    if (Array.isArray(data?.detail)) {
      for (const err of data.detail) {
        let key = Array.isArray(err.loc) ? String(err.loc[err.loc.length - 1]) : 'form';
        // Form-level rules (like "add an email or a phone") come back on the body itself.
        if (key === 'body') key = 'email';
        fields[key] = String(err.msg || 'Invalid value').replace(/^Value error, /, '');
      }
    }
    const msg = typeof data?.detail === 'string' ? data.detail : 'Something went wrong. Please try again.';
    throw new ApiError(msg, res.status, fields);
  }
  return data;
}

export type ChatRole = 'user' | 'assistant';
export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export type ChatEvent =
  | { type: 'meta'; mode: 'ai' | 'fallback' | 'local'; intent?: string; suggest_quote?: boolean; division?: string | null }
  | { type: 'token'; text: string }
  | { type: 'done' }
  | { type: 'error'; message: string };

/**
 * Stream an assistant reply. Uses the backend's Server-Sent Events endpoint
 * when configured, and falls back to the in-browser assistant otherwise.
 */
export async function streamChat(
  messages: ChatMessage[],
  onEvent: (e: ChatEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  if (!hasApi) return localAssistantStream(messages, onEvent, signal);

  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify({ messages }),
      signal,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') return;
    // Backend unreachable: answer locally instead of showing an error.
    return localAssistantStream(messages, onEvent, signal);
  }

  if (res.status === 429) {
    onEvent({ type: 'error', message: 'You are sending messages a little fast. Please wait a moment and try again.' });
    return;
  }
  if (!res.ok || !res.body) return localAssistantStream(messages, onEvent, signal);

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    // SSE frames are separated by a blank line.
    let idx: number;
    while ((idx = buffer.indexOf('\n\n')) !== -1) {
      const frame = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      for (const line of frame.split('\n')) {
        if (!line.startsWith('data:')) continue;
        try {
          onEvent(JSON.parse(line.slice(5).trim()) as ChatEvent);
        } catch {
          /* ignore malformed frames */
        }
      }
    }
  }
}
