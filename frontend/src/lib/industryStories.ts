import type { IndustryId } from './industries';

type Opportunity = { title: string; intent: string; outputs: readonly string[] };
type Story = { audience: string; focus: string; opportunities: readonly Opportunity[]; approach: string };
/** Proposed solutions and deliverables, not case studies or claimed experience. */
export const INDUSTRY_STORIES: Record<IndustryId, Story> = {
  healthcare: {
    audience: 'For clinics, hospitals and digital health teams',
    focus: 'Connect the patient journey.',
    opportunities: [
      { title: 'Patient-facing experiences', intent: 'Make it easier for people to understand services, register and request an appointment.', outputs: ['Patient portal', 'Intake flow', 'Appointment experience'] },
      { title: 'Clinical operations', intent: 'Bring scheduling, administration and internal handoffs into a shared workflow.', outputs: ['Role-based dashboard', 'Work queues', 'Task tracking'] },
      { title: 'Connected systems', intent: 'Reduce repetitive data entry through integrations designed around your team’s existing tools.', outputs: ['Integration plan', 'Workflow automation', 'Access controls'] },
    ],
    approach: 'Map the patient and staff journeys first, then design the interface and confirm data protection requirements before implementing integrations.',
  },
  fintech: {
    audience: 'For fintech products and financial operations teams',
    focus: 'Make money movement understandable.',
    opportunities: [
      { title: 'Customer account experiences', intent: 'Make account information, transaction histories and payment steps easier to follow.', outputs: ['Customer dashboard', 'Transaction view', 'Account journeys'] },
      { title: 'Payments & reconciliation', intent: 'Help operations teams review payment status, match records and investigate exceptions.', outputs: ['Review queue', 'Payment integration', 'Reconciliation workspace'] },
      { title: 'Operational visibility', intent: 'Give teams a clear way to monitor activity with defined permissions and traceable actions.', outputs: ['Reporting dashboard', 'Role-based access', 'Activity log'] },
    ],
    approach: 'Start with the transaction lifecycle and control requirements. Validate data and integration assumptions before connecting to financial systems.',
  },
  'ai-saas': {
    audience: 'For SaaS founders and teams exploring AI',
    focus: 'Turn complex workflows into usable products.',
    opportunities: [
      { title: 'SaaS product foundations', intent: 'Move from a product idea to a usable interface with onboarding and a clear core workflow.', outputs: ['MVP design', 'User onboarding', 'Product dashboard'] },
      { title: 'AI-assisted operations', intent: 'Explore how assistants can classify requests, retrieve information and suggest next steps.', outputs: ['Workflow prototype', 'Human review', 'Evaluation plan'] },
      { title: 'Automation & analytics', intent: 'Connect repetitive tasks across tools and make important activity easier to inspect.', outputs: ['Integration map', 'Automation workflows', 'Usage analytics'] },
    ],
    approach: 'Define what the system should and should not do, prototype the core workflow, and evaluate outputs before enabling automation in production.',
  },
  enterprise: {
    audience: 'For internal operations and IT teams',
    focus: 'Give every process a clear owner.',
    opportunities: [
      { title: 'Asset & inventory management', intent: 'Track equipment, stock movement and handovers instead of relying on disconnected records.', outputs: ['Asset register', 'Issue and return', 'Inventory reporting'] },
      { title: 'Internal business systems', intent: 'Replace scattered spreadsheets with purpose-built tools for routine administrative work.', outputs: ['Admin dashboard', 'Approval flows', 'Permissions'] },
      { title: 'ERP & integrations', intent: 'Extend the systems you already use by making data and workflows easier to connect.', outputs: ['Process mapping', 'Integration layer', 'Operational dashboards'] },
    ],
    approach: 'Understand the current process, trace the source of truth, and design a migration path that works alongside the existing system.',
  },
  ecommerce: {
    audience: 'For retailers, brands and online stores',
    focus: 'Connect the store with what happens next.',
    opportunities: [
      { title: 'Storefront experiences', intent: 'Help shoppers find products, understand details and navigate a clear path to checkout.', outputs: ['Product pages', 'Collection navigation', 'Checkout experience'] },
      { title: 'Order operations', intent: 'Make order status, packing and fulfilment easier for the team to manage.', outputs: ['Order dashboard', 'Fulfilment workflow', 'Status updates'] },
      { title: 'Commerce integrations', intent: 'Connect stock, payment and fulfilment tools so the customer experience and operations stay aligned.', outputs: ['Commerce integration', 'Inventory synchronization', 'Customer communication'] },
    ],
    approach: 'Review the shopping journey and fulfilment process together, then prioritize interfaces and integrations according to the business model.',
  },
};
