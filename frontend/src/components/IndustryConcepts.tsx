import { useState } from 'react';
import type { IndustryId } from '../lib/industries';

const PAYMENTS = [
  { id: 'PAY-1041', name: 'Invoice 1041', amount: '$240.00', matched: true },
  { id: 'PAY-1042', name: 'Invoice 1042', amount: '$680.00', matched: false },
  { id: 'PAY-1043', name: 'Invoice 1043', amount: '$125.00', matched: false },
];
function FintechConcept() {
  const [rows, setRows] = useState(PAYMENTS);
  const [selected, setSelected] = useState('PAY-1042');
  const row = rows.find((item) => item.id === selected)!;
  const matched = rows.filter((item) => item.matched).length;
  return (
    <>
      <div className="concept-heading"><div><p>Payment operations</p><h3>Reconciliation</h3></div>
        <button className="concept-reset" type="button" onClick={() => { setRows(PAYMENTS); setSelected('PAY-1042'); }}>Reset demo</button>
      </div>
      <div className="concept-metrics"><div><span>Payments</span><strong>{rows.length}</strong></div><div><span>Matched</span><strong aria-live="polite">{matched}</strong></div><div><span>Pending review</span><strong>{rows.length - matched}</strong></div></div>
      <div className="concept-list" role="group" aria-label="Example payments">
        {rows.map((item) => (
          <button key={item.id} type="button" aria-pressed={selected === item.id} onClick={() => setSelected(item.id)}>
            <span><strong>{item.name}</strong><small>{item.id}</small></span><span><strong>{item.amount}</strong><small>{item.matched ? 'Matched' : 'Review'}</small></span>
          </button>
        ))}
      </div>
      <button type="button" className="concept-action" disabled={row.matched} onClick={() => setRows((current) => current.map((item) => item.id === selected ? { ...item, matched: true } : item))}>{row.matched ? 'Payment matched' : 'Mark selected payment matched'}</button>
    </>
  );
}

const TICKETS = [
  { title: 'Unable to sign in', request: 'I can’t access my account after resetting my password.', category: 'Account access', team: 'Account support', result: 'Check the reset flow and offer secure account recovery.' },
  { title: 'Invoice request', request: 'Could you send a copy of my latest invoice?', category: 'Billing', team: 'Billing support', result: 'Ask the customer to follow the verified invoice-access process.' },
  { title: 'Feature suggestion', request: 'Can we export reports as CSV?', category: 'Product feedback', team: 'Product team', result: 'Record the request for product review and prioritization.' },
];
function AIConcept() {
  const [selected, setSelected] = useState(0);
  const [ran, setRan] = useState(false);
  const ticket = TICKETS[selected];
  return (
    <>
      <div className="concept-heading"><div><p>AI-enabled workflows</p><h3>Support triage</h3></div>
        <button type="button" className="concept-reset" onClick={() => { setSelected(0); setRan(false); }}>Reset demo</button>
      </div>
      <p className="concept-note">Choose a sample request. This demonstration uses predefined outcomes, not a live AI model.</p>
      <div className="concept-pills" role="group" aria-label="Sample support requests">
        {TICKETS.map((item, i) => <button type="button" key={item.title} aria-pressed={selected === i} onClick={() => { setSelected(i); setRan(false); }}>{item.title}</button>)}
      </div>
      <div className="concept-message"><span>Incoming request</span><p>{ticket.request}</p></div>
      <button className="concept-action" type="button" onClick={() => setRan(true)} disabled={ran}>{ran ? 'Example classified' : 'Run example workflow'}</button>
      {ran && <div className="concept-result" aria-live="polite">
        <div><span>Category</span><strong>{ticket.category}</strong></div><div><span>Route to</span><strong>{ticket.team}</strong></div><div><span>Suggested next step</span><p>{ticket.result}</p></div>
      </div>}
    </>
  );
}

const ASSETS = [
  { id: 'AS-001', name: 'Laptop', holder: '' },
  { id: 'AS-002', name: 'Monitor', holder: 'Demo employee A' },
  { id: 'AS-003', name: 'Mobile device', holder: '' },
];
function EnterpriseConcept() {
  const [assets, setAssets] = useState(ASSETS);
  const [selected, setSelected] = useState('AS-001');
  const [holder, setHolder] = useState('Demo employee A');
  const asset = assets.find((item) => item.id === selected)!;
  const available = assets.filter((item) => !item.holder).length;
  return (
    <>
      <div className="concept-heading"><div><p>Internal operations</p><h3>Equipment register</h3></div>
        <button type="button" className="concept-reset" onClick={() => { setAssets(ASSETS); setSelected('AS-001'); setHolder('Demo employee A'); }}>Reset demo</button>
      </div>
      <div className="concept-metrics"><div><span>Equipment</span><strong>{assets.length}</strong></div><div><span>Available</span><strong aria-live="polite">{available}</strong></div><div><span>Issued</span><strong>{assets.length - available}</strong></div></div>
      <div className="concept-list" role="group" aria-label="Example equipment">
        {assets.map((item) => <button type="button" key={item.id} aria-pressed={selected === item.id} onClick={() => setSelected(item.id)}>
          <span><strong>{item.name}</strong><small>{item.id}</small></span><span><strong>{item.holder ? 'Issued' : 'Available'}</strong><small>{item.holder || 'In store'}</small></span>
        </button>)}
      </div>
      {!asset.holder && <label className="concept-field">Assign to
        <select value={holder} onChange={(e) => setHolder(e.target.value)}><option>Demo employee A</option><option>Demo employee B</option></select>
      </label>}
      <button type="button" className="concept-action" onClick={() => setAssets((current) => current.map((item) => item.id === selected ? { ...item, holder: item.holder ? '' : holder } : item))}>{asset.holder ? 'Return selected equipment' : 'Issue selected equipment'}</button>
    </>
  );
}

type OrderStatus = 'Awaiting packing' | 'Packed' | 'Shipped';
const ORDERS: { id: string; name: string; total: string; status: OrderStatus }[] = [
  { id: 'ORD-301', name: 'Everyday tote', total: '$36.00', status: 'Awaiting packing' },
  { id: 'ORD-302', name: 'Studio notebook', total: '$18.00', status: 'Packed' },
  { id: 'ORD-303', name: 'Travel pouch', total: '$24.00', status: 'Shipped' },
];
function CommerceConcept() {
  const [orders, setOrders] = useState(ORDERS);
  const [selected, setSelected] = useState('ORD-301');
  const order = orders.find((item) => item.id === selected)!;
  const shipped = orders.filter((item) => item.status === 'Shipped').length;
  return (
    <>
      <div className="concept-heading"><div><p>Commerce operations</p><h3>Order fulfilment</h3></div>
        <button type="button" className="concept-reset" onClick={() => { setOrders(ORDERS); setSelected('ORD-301'); }}>Reset demo</button>
      </div>
      <div className="concept-metrics"><div><span>Orders</span><strong>{orders.length}</strong></div><div><span>In progress</span><strong>{orders.length - shipped}</strong></div><div><span>Shipped</span><strong aria-live="polite">{shipped}</strong></div></div>
      <div className="concept-list" role="group" aria-label="Example orders">
        {orders.map((item) => <button type="button" key={item.id} aria-pressed={selected === item.id} onClick={() => setSelected(item.id)}>
          <span><strong>{item.name}</strong><small>{item.id} · {item.total}</small></span><span><strong>{item.status}</strong></span>
        </button>)}
      </div>
      <button type="button" className="concept-action" disabled={order.status === 'Shipped'}
        onClick={() => setOrders((current) => current.map((item) => item.id === selected ? { ...item, status: item.status === 'Awaiting packing' ? 'Packed' : 'Shipped' } : item))}>
        {order.status === 'Awaiting packing' ? 'Mark demo order packed' : order.status === 'Packed' ? 'Mark demo order shipped' : 'Order shipped'}
      </button>
    </>
  );
}

export function IndustryConcept({ id }: { id: Exclude<IndustryId, 'healthcare'> }) {
  return (
    <section className="industry-concept" id="industry-demo" aria-label="Interactive product concept">
      <div className="concept-top"><span>KODE / Product concept</span><span>Fictional demo data</span></div>
      <div className="concept-body">
        {id === 'fintech' ? <FintechConcept /> : id === 'ai-saas' ? <AIConcept /> : id === 'enterprise' ? <EnterpriseConcept /> : <CommerceConcept />}
      </div>
    </section>
  );
}
