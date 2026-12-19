/**
 * In-browser fallback for the assistant.
 *
 * Runs when no backend is configured (static previews) or the backend is
 * down. It retrieves the best-matching facts from the shared content with a
 * small TF-IDF search and writes a short answer from them. The FastAPI
 * backend uses the same approach as its no-API-key fallback, and an LLM
 * (Groq) on top when a key is set.
 */
import type { ChatEvent, ChatMessage } from './api';
import { CONTENT, clean, isPlaceholder, type DivisionId } from './content';

interface Chunk {
  text: string;
  division: DivisionId | null;
  tokens: string[];
}

const STOP = new Set(
  'a an and are as at be but by can do does for from have how i if in is it me my of on or our please so tell that the their there this to us we what when where which who will with you your about any want need get would like hai ka ki ke ko se mein main hum aap kya'.split(
    ' ',
  ),
);

/** Words that mean the same thing for search purposes (English + common Roman Urdu). */
const SYNONYMS: Record<string, string[]> = {
  website: ['web', 'site', 'websites', 'landing'],
  app: ['application', 'mobile', 'android', 'ios'],
  ai: ['chatbot', 'assistant', 'llm', 'agent', 'gpt'],
  automation: ['automate', 'workflow', 'integration'],
  photo: ['photography', 'photographer', 'pictures', 'shoot', 'tasveer'],
  video: ['videography', 'film', 'reel', 'reels', 'videographer'],
  event: ['events', 'decor', 'decoration', 'wedding', 'shaadi', 'mehndi', 'barat', 'walima', 'function', 'party', 'launch'],
  price: ['cost', 'rate', 'rates', 'charges', 'fee', 'budget', 'kitna', 'kitne', 'paise', 'quote', 'package', 'packages'],
  contact: ['phone', 'whatsapp', 'email', 'call', 'number', 'reach'],
  location: ['where', 'city', 'based', 'office', 'address'],
};

const CANON = new Map<string, string>();
for (const [key, words] of Object.entries(SYNONYMS)) {
  CANON.set(key, key);
  for (const w of words) CANON.set(w, key);
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map((w) => CANON.get(w) ?? CANON.get(w.replace(/(ing|ed|es|s)$/, '')) ?? w.replace(/(ing|ed|es|s)$/, ''));
}

function buildChunks(): Chunk[] {
  const chunks: Omit<Chunk, 'tokens'>[] = [];
  const c = CONTENT;
  const company = c.company;
  chunks.push({
    division: null,
    text: `${clean(company.name) || 'We'} offer three divisions: ${c.divisions.map((d) => `${d.name} (${d.short.toLowerCase()})`).join(', ')}. ${company.description}`,
  });
  for (const d of c.divisions) {
    chunks.push({ division: d.id, text: `${d.name}: ${d.intro}` });
    for (const s of d.services) {
      chunks.push({ division: d.id, text: `${s.title} (${d.name}): ${s.summary} Includes ${s.deliverables.join(', ').toLowerCase()}.` });
    }
    chunks.push({ division: d.id, text: `How ${d.name} works: ${d.process.map((p) => `${p.title}, ${p.text.toLowerCase()}`).join(' ')}` });
    for (const f of d.faqs) chunks.push({ division: d.id, text: `${f.q} ${f.a}` });
  }
  for (const p of c.packages) {
    const price = isPlaceholder(p.price) ? 'price on request' : `${p.priceNote ?? ''} ${p.price}`.trim();
    chunks.push({
      division: p.divisions[0],
      text: `${p.name} package (${price}): for ${p.for.toLowerCase()}. Includes ${p.includes.join(', ').toLowerCase()}.`,
    });
  }
  chunks.push({ division: 'tech', text: `Tech pricing: ${c.techQuote.text} Steps: ${c.techQuote.steps.join(', ').toLowerCase()}.` });
  for (const combo of c.combos) chunks.push({ division: null, text: `${combo.title}: ${combo.text}` });
  for (const f of c.faqs) chunks.push({ division: null, text: `${f.q} ${clean(f.a)}` });
  const contactBits = [
    !isPlaceholder(company.email) && `email ${company.email}`,
    !isPlaceholder(company.whatsapp) && `WhatsApp ${company.phoneDisplay || company.whatsapp}`,
  ].filter(Boolean);
  chunks.push({
    division: null,
    text: `Contact: the quickest way is the contact form on this site${contactBits.length ? `, or ${contactBits.join(' or ')}` : ''}. Hours: ${company.hours}. ${company.responseTime}`,
  });
  return chunks.map((ch) => ({ ...ch, tokens: tokenize(ch.text) }));
}

let CHUNKS: Chunk[] | null = null;
let IDF: Map<string, number> | null = null;

function index() {
  if (CHUNKS && IDF) return { chunks: CHUNKS, idf: IDF };
  CHUNKS = buildChunks();
  const df = new Map<string, number>();
  for (const ch of CHUNKS) for (const t of new Set(ch.tokens)) df.set(t, (df.get(t) ?? 0) + 1);
  IDF = new Map([...df].map(([t, n]) => [t, Math.log(1 + CHUNKS!.length / n)]));
  return { chunks: CHUNKS, idf: IDF };
}

function search(query: string, k = 3) {
  const { chunks, idf } = index();
  const q = tokenize(query);
  const scored = chunks.map((ch) => {
    let score = 0;
    for (const t of q) {
      const tf = ch.tokens.filter((x) => x === t).length;
      if (tf) score += (1 + Math.log(tf)) * (idf.get(t) ?? 0);
    }
    return { ch, score: score / Math.sqrt(ch.tokens.length + 4) };
  });
  return scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score).slice(0, k);
}

const GREETING = /^(hi|hey|hello|salam|salaam|assalam|aoa|asalam|good (morning|evening|afternoon))\b/i;
const QUOTE_INTENT = /(quote|price|pricing|cost|book|hire|budget|kitna|kitne|rate|package|interested|start a project|need a|want a)/i;

export function detectDivision(text: string): DivisionId | null {
  const t = tokenize(text);
  if (t.some((w) => ['website', 'app', 'ai', 'automation', 'software'].includes(w))) return 'tech';
  if (t.some((w) => ['photo', 'video', 'editing'].includes(w))) return 'media';
  if (t.some((w) => ['event'].includes(w))) return 'events';
  return null;
}

/** Build the reply text and metadata for the latest user message. */
export function answerLocally(messages: ChatMessage[]) {
  const last = [...messages].reverse().find((m) => m.role === 'user')?.content.trim() ?? '';
  const division = detectDivision(last);
  const suggestQuote = QUOTE_INTENT.test(last);

  if (GREETING.test(last) && last.split(/\s+/).length <= 4) {
    return {
      intent: 'greeting',
      division: null,
      suggestQuote: false,
      text: `Hi! I can answer questions about our three divisions: Tech (websites, apps, AI and automation), Media (photo, video and reels) and Events (decor and event management). What are you planning?`,
    };
  }

  const hits = search(last);
  if (!hits.length || hits[0].score < 0.35) {
    return {
      intent: 'off_topic',
      division,
      suggestQuote,
      text: `I can only help with questions about our services, packages and how we work. For anything else, the team is happy to talk: send a message through the contact page and we'll reply within one working day.`,
    };
  }

  const facts = hits.slice(0, 2).map((h) => h.ch.text);
  let text = facts.join('\n\n');
  if (suggestQuote) {
    text += `\n\nIf you share your date, rough budget and what you need, the team will send you a clear price. You can request a quote below.`;
  }
  return { intent: suggestQuote ? 'quote' : 'question', division: division ?? hits[0].ch.division, suggestQuote, text };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Emit the local answer in the same event format as the backend stream. */
export async function localAssistantStream(
  messages: ChatMessage[],
  onEvent: (e: ChatEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const a = answerLocally(messages);
  onEvent({ type: 'meta', mode: 'local', intent: a.intent, suggest_quote: a.suggestQuote, division: a.division });
  await sleep(350);
  const words = a.text.split(/(\s+)/);
  for (let i = 0; i < words.length; i += 3) {
    if (signal?.aborted) return;
    onEvent({ type: 'token', text: words.slice(i, i + 3).join('') });
    await sleep(18);
  }
  onEvent({ type: 'done' });
}
