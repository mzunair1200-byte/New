import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { OPEN_ASSISTANT_EVENT } from '../components/ChatWidget';
import { Spark } from '../components/Icons';
import { ApiError, hasApi, submitEnquiry, type EnquiryPayload } from '../lib/api';
import { COMPANY, CONTENT, DIVISIONS, clean, isPlaceholder } from '../lib/content';
import { useDarkHeader, useTitle } from '../lib/hooks';
import { useRouter } from '../lib/router';

type Status =
  | { kind: 'idle' }
  | { kind: 'sending' }
  | { kind: 'sent'; message: string }
  | { kind: 'handoff'; text: string; whatsapp?: string; mail?: string }
  | { kind: 'error'; message: string };

const BUDGETS = ['Not sure yet', 'Under PKR 50,000', 'PKR 50,000 to 150,000', 'PKR 150,000 to 500,000', 'Above PKR 500,000'];

const EMPTY: EnquiryPayload = {
  name: '',
  email: '',
  phone: '',
  service: '',
  package: '',
  event_date: '',
  budget: '',
  message: '',
  source: 'contact_form',
  website: '',
};

/** Client-side checks mirror the backend's rules so people see problems before sending. */
function validate(v: EnquiryPayload): Record<string, string> {
  const e: Record<string, string> = {};
  if (v.name.trim().length < 2) e.name = 'Please enter your name.';
  if (!v.email.trim() && !v.phone.trim()) e.email = 'Add an email or a phone number so we can reply.';
  if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = 'This email address does not look right.';
  if (v.phone && v.phone.replace(/\D/g, '').length < 7) e.phone = 'This phone number looks too short.';
  if (!v.service) e.service = 'Choose a service.';
  if (v.message.trim().length < 10) e.message = 'Tell us a little more (at least 10 characters).';
  return e;
}

function summary(v: EnquiryPayload): string {
  const service = DIVISIONS.find((d) => d.id === v.service)?.name ?? (v.service === 'combo' ? 'Tech and media together' : v.service);
  return [
    `Hi, I'm ${v.name}.`,
    `Service: ${service}${v.package ? ` (${v.package})` : ''}`,
    v.event_date && `Date: ${v.event_date}`,
    v.budget && `Budget: ${v.budget}`,
    v.email && `Email: ${v.email}`,
    v.phone && `Phone: ${v.phone}`,
    '',
    v.message,
  ]
    .filter((x): x is string => typeof x === 'string')
    .join('\n');
}

export default function Contact() {
  useTitle(`Contact | ${COMPANY.name}`);
  const hero = useDarkHeader<HTMLElement>();
  const { params } = useRouter();
  const [values, setValues] = useState<EnquiryPayload>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  // Pre-fill from links like /contact?service=media&package=Brand%20Content or from the assistant.
  useEffect(() => {
    setValues((v) => ({
      ...v,
      service: params.get('service') ?? v.service,
      package: params.get('package') ?? v.package,
      message: params.get('note') ? `${params.get('note')}\n\n` : v.message,
      source: params.get('from') === 'assistant' ? 'assistant' : 'contact_form',
    }));
  }, [params]);

  const packageOptions = useMemo(
    () => CONTENT.packages.filter((p) => !values.service || p.divisions.includes(values.service as never)),
    [values.service],
  );

  const set = (key: keyof EnquiryPayload) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: '' }));
  };

  const handoff = (v: EnquiryPayload) => {
    const text = summary(v);
    const wa = !isPlaceholder(COMPANY.whatsapp) ? `https://wa.me/${COMPANY.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(text)}` : undefined;
    const mail = !isPlaceholder(COMPANY.email)
      ? `mailto:${COMPANY.email}?subject=${encodeURIComponent(`Enquiry from ${v.name}`)}&body=${encodeURIComponent(text)}`
      : undefined;
    setStatus({ kind: 'handoff', text, whatsapp: wa, mail });
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (values.website) return; // bot filled the honeypot
    const found = validate(values);
    setErrors(found);
    if (Object.values(found).some(Boolean)) {
      document.getElementById(`f-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    if (!hasApi) return handoff(values);

    setStatus({ kind: 'sending' });
    try {
      const res = await submitEnquiry(values);
      setStatus({ kind: 'sent', message: res.message });
      setValues({ ...EMPTY });
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fields).length) {
        setErrors(err.fields);
        setStatus({ kind: 'idle' });
      } else if (err instanceof ApiError && err.status === 429) {
        setStatus({ kind: 'error', message: 'Too many messages from this connection. Please wait a few minutes and try again.' });
      } else {
        // Backend unreachable: still let the visitor reach us.
        handoff(values);
      }
    }
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* clipboard can be blocked; the text stays visible to copy by hand */
    }
  };

  const field = (key: keyof EnquiryPayload) => ({
    id: `f-${key}`,
    name: key,
    value: values[key],
    onChange: set(key),
    'aria-invalid': errors[key] ? true : undefined,
    'aria-describedby': errors[key] ? `e-${key}` : undefined,
    className: 'input',
  });

  const err = (key: string) =>
    errors[key] ? (
      <span id={`e-${key}`} className="field-error">
        {errors[key]}
      </span>
    ) : null;

  return (
    <>
      <section ref={hero} className="page-hero page-hero--dark">
        <div className="container inner">
          <span className="kicker">Contact</span>
          <h1>
            Tell us what you are <span className="serif">planning.</span>
          </h1>
          <p className="lead">A website, an app, a shoot, or all of it. Send a few details and we'll come back with ideas and a clear price. {COMPANY.responseTime}</p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container contact-grid">
          <div className="form-card">
            {status.kind === 'sent' ? (
              <div className="form-status form-status--ok" role="status">
                <strong>Thank you, your message is in.</strong>
                <p style={{ marginTop: 6 }}>{status.message}</p>
              </div>
            ) : status.kind === 'handoff' ? (
              <div className="form-status form-status--warn" role="status" style={{ display: 'grid', gap: 12 }}>
                <strong>Your message is ready to send.</strong>
                {status.whatsapp || status.mail ? (
                  <div className="btn-row">
                    {status.whatsapp && (
                      <a className="btn btn--sm" href={status.whatsapp} target="_blank" rel="noreferrer">
                        Send on WhatsApp
                      </a>
                    )}
                    {status.mail && (
                      <a className="btn btn--sm btn--ghost" href={status.mail}>
                        Send by email
                      </a>
                    )}
                  </div>
                ) : (
                  <p>
                    <span className="ph">Contact details are not added yet</span>, so this preview can't send it. Once the email and WhatsApp
                    number are set in <code>content/company.json</code> (or the backend is connected), this button sends it straight to the team.
                  </p>
                )}
                <pre style={{ whiteSpace: 'pre-wrap', margin: 0, font: 'inherit', background: '#fff', padding: 12, borderRadius: 10 }}>{status.text}</pre>
                <div className="btn-row">
                  <button type="button" className="btn btn--sm btn--ghost" onClick={() => void copy(status.text)}>
                    Copy message
                  </button>
                  <button type="button" className="btn btn--sm btn--ghost" onClick={() => setStatus({ kind: 'idle' })}>
                    Edit
                  </button>
                </div>
              </div>
            ) : (
              <form className="form" onSubmit={onSubmit} noValidate>
                <label className="field-label">
                  Your name
                  <input {...field('name')} autoComplete="name" required />
                  {err('name')}
                </label>
                <label className="field-label">
                  Service
                  <select {...field('service')} required>
                    <option value="">Choose one</option>
                    {DIVISIONS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}: {d.short}
                      </option>
                    ))}
                    <option value="combo">Tech and media together</option>
                  </select>
                  {err('service')}
                </label>
                <label className="field-label">
                  Email <span className="opt">(or phone)</span>
                  <input {...field('email')} type="email" autoComplete="email" inputMode="email" />
                  {err('email')}
                </label>
                <label className="field-label">
                  Phone or WhatsApp <span className="opt">(optional)</span>
                  <input {...field('phone')} type="tel" autoComplete="tel" inputMode="tel" />
                  {err('phone')}
                </label>
                {values.service !== 'tech' && (
                  <label className="field-label">
                    Package <span className="opt">(optional)</span>
                    <select {...field('package')}>
                      <option value="">Not sure yet</option>
                      {packageOptions.map((p) => (
                        <option key={p.name} value={p.name}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="field-label">
                  {values.service === 'tech' ? 'Ideal launch date' : 'Shoot date'} <span className="opt">(optional)</span>
                  <input {...field('event_date')} type="date" />
                </label>
                <label className={`field-label${values.service === 'tech' ? '' : ' full'}`}>
                  Budget <span className="opt">(optional)</span>
                  <select {...field('budget')}>
                    <option value="">Choose a range</option>
                    {BUDGETS.map((b) => (
                      <option key={b}>{b}</option>
                    ))}
                  </select>
                </label>
                <label className="field-label full">
                  What do you need?
                  <textarea {...field('message')} rows={5} placeholder="A few lines about the project or the shoot." />
                  {err('message')}
                </label>
                <div className="honeypot" aria-hidden="true">
                  <label>
                    Website
                    <input tabIndex={-1} autoComplete="off" {...field('website')} />
                  </label>
                </div>
                {status.kind === 'error' && (
                  <div className="form-status form-status--err full" role="alert">
                    {status.message}
                  </div>
                )}
                <div className="full btn-row" style={{ alignItems: 'center', justifyContent: 'space-between' }}>
                  <p className="muted" style={{ fontSize: '0.88rem', maxWidth: '40ch' }}>
                    We only use your details to reply to this enquiry.
                  </p>
                  <button type="submit" className="btn" disabled={status.kind === 'sending'}>
                    {status.kind === 'sending' ? 'Sending…' : 'Send enquiry'}
                  </button>
                </div>
              </form>
            )}
          </div>

          <aside className="info-card on-dark">
            <div style={{ display: 'grid', gap: 8 }}>
              <h2 style={{ fontSize: '1.6rem' }}>Other ways to reach us</h2>
              <p className="muted" style={{ color: '#a3a6ad' }}>{COMPANY.responseTime}</p>
            </div>
            <ul className="info-list">
              <li>
                <span>Email</span>
                {isPlaceholder(COMPANY.email) ? <strong className="ph">To add</strong> : <strong>{COMPANY.email}</strong>}
              </li>
              <li>
                <span>WhatsApp</span>
                {isPlaceholder(COMPANY.phoneDisplay) ? <strong className="ph">To add</strong> : <strong>{COMPANY.phoneDisplay}</strong>}
              </li>
              <li>
                <span>Based in</span>
                {isPlaceholder(COMPANY.location) ? <strong className="ph">{clean(COMPANY.location) || 'To add'}</strong> : <strong>{COMPANY.location}</strong>}
              </li>
              <li>
                <span>Hours</span>
                <strong>{COMPANY.hours}</strong>
              </li>
            </ul>
            <button type="button" className="btn btn--light" onClick={() => window.dispatchEvent(new Event(OPEN_ASSISTANT_EVENT))}>
              <Spark size={18} /> Ask our AI assistant
            </button>
          </aside>
        </div>
      </section>
    </>
  );
}
