/**
 * Typed access to the shared site content in /content/company.json.
 *
 * The same JSON file feeds the FastAPI assistant, so the website and the AI
 * always say the same thing. Edit the JSON, not the components.
 */
import raw from '../../../content/company.json';

export type DivisionId = 'tech' | 'media';

export interface Service {
  title: string;
  summary: string;
  deliverables: string[];
}

export interface Division {
  id: DivisionId;
  name: string;
  color: string;
  short: string;
  headline: string;
  intro: string;
  pricing: 'packages' | 'quote';
  highlights: string[];
  services: Service[];
  process: { title: string; text: string }[];
  faqs: { q: string; a: string }[];
}

export interface Package {
  name: string;
  divisions: DivisionId[];
  price: string;
  priceNote?: string;
  for: string;
  includes: string[];
  popular?: boolean;
}

export interface WorkItem {
  title: string;
  division: DivisionId;
  kind: string;
  summary: string;
  image: string;
  link?: string;
  featured?: boolean;
  placeholder?: boolean;
}

export interface Content {
  company: {
    name: string;
    nameIsPlaceholder: boolean;
    tagline: string;
    description: string;
    statement: string;
    location: string;
    email: string;
    whatsapp: string;
    phoneDisplay: string;
    hours: string;
    responseTime: string;
    social: Record<string, string>;
  };
  hero: { eyebrow: string; headline: [string, string]; description: string; workLabel: string };
  cta: { label: string; short: string };
  divisions: Division[];
  combos: { title: string; divisions: DivisionId[]; text: string }[];
  process: { title: string; text: string }[];
  faqs: { q: string; a: string }[];
  packages: Package[];
  techQuote: { title: string; text: string; steps: string[] };
  work: WorkItem[];
  testimonials: { quote: string; name: string; role: string }[];
  /** Reserved proof metrics. Values stay placeholders until real numbers are confirmed. */
  stats: { value: string; label: string }[];
  about: {
    headline: string;
    story: string;
    values: { title: string; text: string }[];
    team: { name: string; role: string }[];
  };
}

export const CONTENT = raw as unknown as Content;
export const COMPANY = CONTENT.company;
export const DIVISIONS = CONTENT.divisions;

/** Marker used in content for values that still need filling in. */
export const PLACEHOLDER = '__PLACEHOLDER__';

/** True when a value has not been filled in yet. */
export const isPlaceholder = (value: string | null | undefined): boolean =>
  !value || value.includes(PLACEHOLDER);

/** Strip the marker so a placeholder reads naturally on the page. */
export const clean = (value: string): string => value.replaceAll(PLACEHOLDER, '').replace(/\s+/g, ' ').trim();

export const getDivision = (id: DivisionId): Division => {
  const d = DIVISIONS.find((x) => x.id === id);
  if (!d) throw new Error(`Unknown division: ${id}`);
  return d;
};

export const divisionColor = (id: DivisionId): string => getDivision(id).color;
