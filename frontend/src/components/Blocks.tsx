/** Reusable page sections: CTA band, FAQ, work card, package card, placeholder note. */
import type { ReactNode } from 'react';
import { CONTENT, getDivision, isPlaceholder, type DivisionId, type Package, type WorkItem } from '../lib/content';
import { Link } from '../lib/router';
import { CoverArt } from './Art';
import { Arrow } from './Icons';

export function PlaceholderNote({ children = 'Placeholder' }: { children?: ReactNode }) {
  return <span className="ph-note">{children}</span>;
}

export function Chip({ id }: { id: DivisionId }) {
  const d = getDivision(id);
  return (
    <span className="chip">
      <span className="nav-dot" style={{ background: d.color }} aria-hidden="true" />
      {d.name}
    </span>
  );
}

export function CtaBand({ title = 'Tell us what you are planning.', text }: { title?: string; text?: string }) {
  return (
    <section className="section" style={{ paddingTop: 0 }}>
      <div className="container">
        <div className="cta-band reveal on-dark">
          <svg className="shapes" viewBox="0 0 300 300" aria-hidden="true">
            <rect x="40" y="60" width="110" height="110" rx="26" fill="#3157ff" transform="rotate(-14 95 115)" />
            <circle cx="215" cy="95" r="52" fill="#ff5b3a" />
            <ellipse cx="185" cy="225" rx="62" ry="34" fill="none" stroke="#f5b400" strokeWidth="26" />
          </svg>
          <div>
            <h2>{title}</h2>
            <p>{text ?? `A free first call, a clear plan and one team from start to finish. ${CONTENT.company.responseTime}`}</p>
          </div>
          <div className="btn-row">
            <Link to="/contact" className="btn btn--light">
              {CONTENT.cta.label} <Arrow />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="faq">
      {items.map((f) => (
        <details key={f.q}>
          <summary>
            {f.q}
            <span className="plus" aria-hidden="true" />
          </summary>
          <p>{f.a.replaceAll('__PLACEHOLDER__ ', '').replaceAll('__PLACEHOLDER__', '')}</p>
        </details>
      ))}
    </div>
  );
}

export function WorkCard({ item, index = 0 }: { item: WorkItem; index?: number }) {
  const d = getDivision(item.division);
  const body = (
    <>
      <div className="cover">
        {item.image ? <img src={item.image} alt={item.title} loading="lazy" /> : <CoverArt id={item.division} seed={index} />}
        {item.placeholder && <PlaceholderNote>Your project here</PlaceholderNote>}
      </div>
      <div className="meta">
        <span>{item.kind}</span>
        <Chip id={d.id} />
      </div>
      <h3>{item.title}</h3>
      <p>{item.summary}</p>
    </>
  );
  return item.link ? (
    <a className="work-card reveal" href={item.link} target="_blank" rel="noreferrer">
      {body}
    </a>
  ) : (
    <article className="work-card reveal">{body}</article>
  );
}

export function PackageCard({ pkg }: { pkg: Package }) {
  const noPrice = isPlaceholder(pkg.price);
  const service = pkg.divisions[0];
  return (
    <article className={`package reveal${pkg.popular ? ' package--popular on-dark' : ''}`}>
      {pkg.popular && <span className="badge">Most booked</span>}
      <div style={{ display: 'grid', gap: 12 }}>
        <div className="chips">
          {pkg.divisions.map((id) => (
            <Chip key={id} id={id} />
          ))}
        </div>
        <h3>{pkg.name}</h3>
        <p className="muted">{pkg.for}</p>
      </div>
      <div className="price">
        <small className="muted">{pkg.priceNote ?? 'from'}</small>
        {noPrice ? (
          <strong className="ph" title="Placeholder: set the starting price in content/company.json">
            Price on request
          </strong>
        ) : (
          <strong>{pkg.price}</strong>
        )}
      </div>
      <ul className="check-list">
        {pkg.includes.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
      <Link
        to={`/contact?service=${service}&package=${encodeURIComponent(pkg.name)}`}
        className={`btn${pkg.popular ? ' btn--light' : ' btn--ghost'}`}
      >
        Ask about {pkg.name} <Arrow />
      </Link>
    </article>
  );
}

export function TechQuote() {
  const q = CONTENT.techQuote;
  return (
    <div className="quote-card reveal">
      <div>
        <h3>{q.title}</h3>
        <p>{q.text}</p>
        <div className="btn-row" style={{ marginTop: 24 }}>
          <Link to="/contact?service=tech" className="btn btn--light">
            Get a tech quote <Arrow />
          </Link>
        </div>
      </div>
      <ul className="quote-steps">
        {q.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </div>
  );
}
