import type { IndustryId } from '../lib/industries';

function HealthcareVisual() {
  return (
    <div className="sector-health">
      <div className="sector-visual-title"><span>Patient journey</span><span>Outpatient concept</span></div>
      <div className="sector-health-person"><span className="sector-health-avatar">DP</span><div><strong>Demo patient</strong><small>Consultation · DP-001</small></div></div>
      <ol className="sector-health-path">
        <li><span>✓</span><div><strong>Intake</strong><small>Registration received</small></div></li>
        <li><span>02</span><div><strong>Appointment</strong><small>Choose a time slot</small></div></li>
        <li><span>03</span><div><strong>Care coordination</strong><small>Ready for team handoff</small></div></li>
      </ol>
    </div>
  );
}

function FintechVisual() {
  const payments = [{ id: '1041', amount: 240 }, { id: '1042', amount: 680 }, { id: '1043', amount: 125 }];
  return (
    <div className="sector-fintech">
      <div className="sector-visual-title"><span>Payment overview</span><span>Demo ledger</span></div>
      <p className="sector-large-value">$1,045<span>.00</span></p>
      <p className="sector-value-label">Sample transaction total</p>
      <div className="sector-ledger">
        {payments.map((item) => (
          <div key={item.id}><span>PAY-{item.id}</span><div className="sector-ledger-track"><span style={{ width: `${item.amount / 680 * 100}%` }} /></div><strong>${item.amount}</strong></div>
        ))}
      </div>
      <div className="sector-visual-foot"><span><i /> Matched: 1</span><span>Pending review: 2</span></div>
    </div>
  );
}

function AIVisual() {
  return (
    <div className="sector-ai">
      <div className="sector-visual-title"><span>Support routing</span><span>Concept flow</span></div>
      <div className="sector-ai-flow">
        <div className="sector-ai-input"><small>Input</small><strong>Customer request</strong></div>
        <div className="sector-flow-line" aria-hidden="true" />
        <div className="sector-ai-core"><small>Classification</small><strong>Identify intent</strong></div>
        <div className="sector-flow-line" aria-hidden="true" />
        <div className="sector-ai-outputs"><div><small>Route to</small><strong>Account</strong></div><div><small>Route to</small><strong>Billing</strong></div><div><small>Route to</small><strong>Product</strong></div></div>
      </div>
      <p className="sector-value-label">Review suggested next steps before acting.</p>
    </div>
  );
}

function EnterpriseVisual() {
  return (
    <div className="sector-enterprise">
      <div className="sector-visual-title"><span>Equipment register</span><span>Demo inventory</span></div>
      <div className="sector-asset-counts"><div><strong>02</strong><small>Available</small></div><div><strong>01</strong><small>Issued</small></div></div>
      <div className="sector-assets">
        <div><span className="sector-asset-shape laptop" aria-hidden="true" /><span><strong>Laptop</strong><small>AS-001</small></span><b>In store</b></div>
        <div><span className="sector-asset-shape monitor" aria-hidden="true" /><span><strong>Monitor</strong><small>AS-002</small></span><b>Issued</b></div>
        <div><span className="sector-asset-shape mobile" aria-hidden="true" /><span><strong>Mobile device</strong><small>AS-003</small></span><b>In store</b></div>
      </div>
    </div>
  );
}

function CommerceVisual() {
  return (
    <div className="sector-commerce">
      <div className="sector-visual-title"><span>Product collection</span><span>Demo storefront</span></div>
      <div className="sector-products">
        <div><div className="sector-product-frame"><span className="sector-product-shape tote" /></div><strong>Everyday tote</strong><small>$36.00</small></div>
        <div><div className="sector-product-frame"><span className="sector-product-shape notebook" /></div><strong>Studio notebook</strong><small>$18.00</small></div>
        <div><div className="sector-product-frame"><span className="sector-product-shape pouch" /></div><strong>Travel pouch</strong><small>$24.00</small></div>
      </div>
      <div className="sector-visual-foot"><span>Storefront</span><span>Order fulfilment →</span></div>
    </div>
  );
}

/** Original HTML/CSS concept illustrations. No stock imagery, fake client
 * evidence, external requests, or duplicate interactive demo state. */
export function IndustryHeroVisual({ id }: { id: IndustryId }) {
  return (
    <div className="sector-hero-visual" data-industry={id} aria-label="Illustrative product concept">
      <div className="sector-visual-top"><span>KODE / Concept preview</span><span>Illustrative data</span></div>
      <div className="sector-visual-body">
        {id === 'healthcare' ? <HealthcareVisual /> : id === 'fintech' ? <FintechVisual /> : id === 'ai-saas' ? <AIVisual /> : id === 'enterprise' ? <EnterpriseVisual /> : <CommerceVisual />}
      </div>
    </div>
  );
}
