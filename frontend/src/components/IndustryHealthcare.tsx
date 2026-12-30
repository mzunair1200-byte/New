import { useState } from 'react';
import { Link } from '../lib/router';
import { Arrow } from './Icons';

type Step = 'intake' | 'schedule' | 'handoff';
const STEPS = [
  { id: 'intake', title: 'Patient intake', text: 'Bring enquiries and registration into one clear workflow.' },
  { id: 'schedule', title: 'Appointment scheduling', text: 'Make availability and booking easier to manage.' },
  { id: 'handoff', title: 'Care coordination', text: 'Give the care team a shared view of the next step.' },
] as const;
const SLOTS = ['09:30', '10:15', '11:00'] as const;

/** An intentionally fictional, working UI concept. No patient data is
 * collected, no messages are sent, and no backend is required. */
export function IndustryHealthcare({ embedded = false }: { embedded?: boolean }) {
  const [step, setStep] = useState<Step>('intake');
  const [reviewed, setReviewed] = useState(false);
  const [slot, setSlot] = useState<string | null>(null);
  const [booked, setBooked] = useState(false);
  const [ready, setReady] = useState(false);
  const done = { intake: reviewed, schedule: booked, handoff: ready };
  const completed = Number(reviewed) + Number(booked) + Number(ready);
  const current = STEPS.find((item) => item.id === step)!;

  const reset = () => {
    setStep('intake');
    setReviewed(false);
    setSlot(null);
    setBooked(false);
    setReady(false);
  };

  return (
    <section id={embedded ? "industry-demo" : "industries"} className={`health-industry${embedded ? " health-industry--embedded" : ""}`} aria-label={embedded ? "Interactive healthcare concept" : undefined} aria-labelledby={embedded ? undefined : "health-heading"}>
      <div className="container health-container">
        {!embedded && <header className="health-intro reveal">
          <div>
            <p className="health-eyebrow">Industries <span aria-hidden="true">/</span> Healthcare</p>
            <h2 id="health-heading">Care,<br />connected.</h2>
          </div>
          <div className="health-intro-copy">
            <p>Digital experiences that help healthcare teams manage everyday workflows, from the first patient enquiry to the next appointment.</p>
            <Link to="/contact?service=tech" className="health-contact">Discuss a healthcare project <Arrow size={18} /></Link>
          </div>
        </header>}

        <div className="health-experience reveal">
          <div className="health-experience-rail">
            <p className="health-rail-label">Explore the workflow</p>
            <div className="health-step-list" role="group" aria-label="Healthcare workflow stages">
              {STEPS.map((item, i) => (
                <button key={item.id} type="button" className="health-step" aria-pressed={step === item.id} onClick={() => setStep(item.id)}>
                  <span className="health-step-number">{String(i + 1).padStart(2, '0')}</span>
                  <span className="health-step-text">
                    <strong>{item.title}</strong>
                    {step === item.id && <span>{item.text}</span>}
                  </span>
                  <span className="health-step-icon" aria-hidden="true">{done[item.id] ? '✓' : step === item.id ? '↗' : '+'}</span>
                </button>
              ))}
            </div>
            <div className="health-progress" aria-live="polite">
              <span>{completed} of 3 steps complete</span>
              <div className="health-progress-track" aria-hidden="true">
                {STEPS.map((item) => <span key={item.id} data-done={done[item.id]} />)}
              </div>
            </div>
          </div>

          <div className="health-demo">
            <div className="health-demo-top">
              <div className="health-demo-brand">
                <span className="health-demo-mark" aria-hidden="true">+</span>
                <span>Care desk</span>
              </div>
              <span className="health-demo-label">Interactive concept · demo data</span>
              <button type="button" className="health-reset" onClick={reset}>Reset demo</button>
            </div>
            <div className="health-demo-canvas">
              <div className="health-demo-context">
                <div>
                  <p className="health-demo-small">Outpatient workflow</p>
                  <h3>{current.title}</h3>
                </div>
                <span className="health-demo-status" data-complete={done[step]}>{done[step] ? 'Complete' : 'In progress'}</span>
              </div>
              <div className="health-patient">
                <div className="health-patient-avatar" aria-hidden="true">DP</div>
                <div><strong>Demo patient</strong><span>Sample record · DP-001</span></div>
                <span className="health-patient-type">New visit</span>
              </div>

              <div key={step} className="health-demo-stage">
                {step === 'intake' && (
                  <>
                    <div className="health-demo-fields">
                      <div><span>Registration</span><strong>Received</strong></div>
                      <div><span>Visit type</span><strong>Consultation</strong></div>
                      <div><span>Intake review</span><strong>{reviewed ? 'Reviewed' : 'Awaiting review'}</strong></div>
                    </div>
                    <button type="button" className="health-demo-action" onClick={() => { setReviewed(true); setStep('schedule'); }}>
                      {reviewed ? 'Continue to scheduling' : 'Review intake'} <Arrow size={16} />
                    </button>
                  </>
                )}
                {step === 'schedule' && (
                  <>
                    <p className="health-demo-small health-slot-label">Example appointment slots</p>
                    <div className="health-slot-grid" role="group" aria-label="Choose a demo appointment time">
                      {SLOTS.map((time) => (
                        <button key={time} type="button" aria-pressed={slot === time}
                          onClick={() => { if (slot !== time) { setSlot(time); setBooked(false); setReady(false); } }}>
                          <strong>{time}</strong><span>{booked && slot === time ? 'Booked' : slot === time ? 'Selected' : 'Available'}</span>
                        </button>
                      ))}
                    </div>
                    <button type="button" className="health-demo-action" disabled={!slot}
                      onClick={() => { setBooked(true); setStep('handoff'); }}>
                      {booked ? 'Continue to handoff' : 'Confirm demo appointment'} <Arrow size={16} />
                    </button>
                  </>
                )}
                {step === 'handoff' && (
                  <>
                    <div className="health-handoff">
                      <div><span>Patient intake</span><strong data-complete={reviewed}>{reviewed ? 'Reviewed' : 'Pending'}</strong></div>
                      <div><span>Appointment</span><strong data-complete={booked}>{booked ? slot : 'Pending'}</strong></div>
                      <div><span>Care team handoff</span><strong data-complete={ready}>{ready ? 'Ready' : 'Pending'}</strong></div>
                    </div>
                    <button type="button" className="health-demo-action" disabled={!reviewed || !booked || ready}
                      onClick={() => setReady(true)}>
                      {ready ? 'Demo workflow complete' : 'Mark handoff ready'} <span aria-hidden="true">{ready ? '✓' : '↗'}</span>
                    </button>
                    {(!reviewed || !booked) && <p className="health-demo-help">Review intake and confirm an appointment first.</p>}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="health-foot">
          <p>Patient portals <span>·</span> Scheduling <span>·</span> Internal healthcare systems <span>·</span> Workflow automation</p>
          <Link to="/tech" className="health-contact">Explore technology services <Arrow size={16} /></Link>
        </div>
      </div>
    </section>
  );
}
