/** One registry for homepage navigation, the client router and static-build
 * route generation. Content describes capabilities, not claimed client work. */
export const INDUSTRIES = [
  {
    id: 'healthcare', name: 'Healthcare', headline: 'Care, connected.',
    summary: 'Digital experiences that connect patients, teams and everyday healthcare workflows.',
    capabilities: ['Patient portals', 'Appointment scheduling', 'Clinical operations', 'Workflow automation'],
    concept: 'Outpatient workflow',
  },
  {
    id: 'fintech', name: 'Fintech', headline: 'Clarity in every transaction.',
    summary: 'Financial interfaces and operational tools that make complex transactions easier to understand and manage.',
    capabilities: ['Payment integrations', 'Transaction dashboards', 'Reconciliation tools', 'Account portals'],
    concept: 'Payment reconciliation',
  },
  {
    id: 'ai-saas', name: 'AI & SaaS', headline: 'Intelligence at work.',
    summary: 'Purpose-built digital products and AI-enabled workflows that help teams work with less friction.',
    capabilities: ['AI assistants', 'SaaS platforms', 'Workflow automation', 'Analytics'],
    concept: 'Support triage',
  },
  {
    id: 'enterprise', name: 'Enterprise', headline: 'Operations, in sync.',
    summary: 'Internal systems that connect the people, equipment and processes behind a growing business.',
    capabilities: ['Inventory management', 'Internal platforms', 'ERP integrations', 'Operational dashboards'],
    concept: 'Asset handover',
  },
  {
    id: 'ecommerce', name: 'E-commerce', headline: 'From discovery to delivery.',
    summary: 'Commerce experiences built around the journey from product discovery to order fulfilment.',
    capabilities: ['Online storefronts', 'Commerce integrations', 'Order management', 'Product experiences'],
    concept: 'Order fulfilment',
  },
] as const;

export type Industry = (typeof INDUSTRIES)[number];
export type IndustryId = Industry['id'];
export type IndustryPageId = `industries/${IndustryId}`;

export const industryPath = (id: IndustryId): `/industries/${IndustryId}` => `/industries/${id}`;
export const INDUSTRY_ROUTES: IndustryPageId[] = INDUSTRIES.map((item) => `industries/${item.id}` as const);

export function industryForRoute(route: string): Industry | undefined {
  return INDUSTRIES.find((item) => route === `industries/${item.id}`);
}

export function industryContact(industry: Industry) {
  return `/contact?service=tech&note=${encodeURIComponent(`I'm interested in a ${industry.name} project.`)}`;
}
