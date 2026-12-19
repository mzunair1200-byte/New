import { DivisionArt } from '../components/Art';
import { Chip, CtaBand, Faq, PackageCard, TechQuote, WorkCard } from '../components/Blocks';
import { Arrow } from '../components/Icons';
import { Stage } from '../components/Stage';
import { COMPANY, CONTENT, DIVISIONS } from '../lib/content';
import { useReveal, useTitle } from '../lib/hooks';
import { Link } from '../lib/router';

const MARQUEE = DIVISIONS.flatMap((d) => d.services.map((s) => ({ label: s.title, color: d.color })));

export default function Home() {
  useTitle(`${COMPANY.name} | ${COMPANY.tagline}`);
  useReveal();
  const featured = CONTENT.work.filter((w) => w.featured).slice(0, 3);

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="kicker">{COMPANY.tagline}</span>
            <h1>
              The website, the shoot and the event. <em>One team.</em>
            </h1>
            <p className="lead">
              We build software, capture photo and video, and run events. Hire one division, or bring us the whole
              project and deal with one partner from the first call to the last guest.
            </p>
            <div className="btn-row">
              <Link to="/contact" className="btn">
                {CONTENT.cta.label} <Arrow />
              </Link>
              <Link to="/work" className="btn btn--ghost">
                See our work
              </Link>
            </div>
            <ul className="hero-points" aria-label="Our divisions">
              {DIVISIONS.map((d) => (
                <li key={d.id}>
                  <span className="nav-dot" style={{ background: d.color }} aria-hidden="true" />
                  {d.short}
                </li>
              ))}
            </ul>
          </div>
          <Stage caption="Tap a shape to explore that division" />
        </div>
      </section>

      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[...MARQUEE, ...MARQUEE].map((m, i) => (
            <span className="marquee-item" key={i}>
              <span className="nav-dot" style={{ background: m.color }} />
              {m.label}
            </span>
          ))}
        </div>
      </div>

      <section className="section">
        <div className="container">
          <div className="section-head section-head--split reveal">
            <div style={{ display: 'grid', gap: 18 }}>
              <span className="kicker">What we do</span>
              <h2>Three crafts that work better side by side.</h2>
            </div>
            <p className="lead">
              Each division has its own specialists and its own process. Together they cover everything a brand,
              a business or a big day needs.
            </p>
          </div>
          <div className="grid-3">
            {DIVISIONS.map((d) => (
              <Link key={d.id} to={`/${d.id}`} className="division-card reveal" data-division={d.id}>
                <div className="field" style={{ background: d.color }}>
                  <h3>{d.name}</h3>
                  <DivisionArt id={d.id} className="art" />
                </div>
                <div className="body">
                  <p>{d.short}</p>
                  <ul className="check-list">
                    {d.services.map((s) => (
                      <li key={s.title}>{s.title}</li>
                    ))}
                  </ul>
                  <span className="text-link">
                    Explore {d.name} <Arrow size={16} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--ink">
        <div className="container">
          <div className="section-head section-head--split reveal">
            <div style={{ display: 'grid', gap: 18 }}>
              <span className="kicker">Better together</span>
              <h2>One plan, one team, no hand-offs between vendors.</h2>
            </div>
            <p className="lead">
              Most projects need more than one skill. Because ours sit in the same team, the details never fall
              between three different companies.
            </p>
          </div>
          <div className="combo-list">
            {CONTENT.combos.map((c) => (
              <div className="combo reveal" key={c.title}>
                <h3>{c.title}</h3>
                <p>{c.text}</p>
                <div className="chips">
                  {c.divisions.map((id) => (
                    <Chip key={id} id={id} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head section-head--split reveal">
            <div style={{ display: 'grid', gap: 18 }}>
              <span className="kicker">Selected work</span>
              <h2>Recent projects across all three divisions.</h2>
            </div>
            <div>
              <Link to="/work" className="text-link">
                View all work <Arrow size={16} />
              </Link>
            </div>
          </div>
          <div className="work-grid">
            {featured.map((w, i) => (
              <WorkCard key={w.title} item={w} index={i} />
            ))}
          </div>
        </div>
      </section>

      <section className="section section--paper">
        <div className="container">
          <div className="section-head reveal">
            <span className="kicker">How it works</span>
            <h2>From first call to finished work in four steps.</h2>
          </div>
          <ol className="steps">
            {CONTENT.process.map((p) => (
              <li key={p.title} className="reveal">
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head section-head--split reveal">
            <div style={{ display: 'grid', gap: 18 }}>
              <span className="kicker">Packages</span>
              <h2>Clear starting prices for media and events.</h2>
            </div>
            <p className="lead">Every package can be adjusted. Tech projects get a fixed quote after a free call.</p>
          </div>
          <div className="grid-3">
            {CONTENT.packages.map((p) => (
              <PackageCard key={p.name} pkg={p} />
            ))}
          </div>
          <TechQuote />
        </div>
      </section>

      <section className="section section--paper">
        <div className="container faq-layout">
          <div className="section-head reveal" style={{ marginBottom: 0 }}>
            <span className="kicker">Questions</span>
            <h2>Good to know before you call.</h2>
            <p className="muted">Still curious? Ask our assistant in the corner, or get in touch.</p>
          </div>
          <div className="reveal">
            <Faq items={CONTENT.faqs} />
          </div>
        </div>
      </section>

      <div style={{ paddingTop: 'var(--section)' }}>
        <CtaBand />
      </div>
    </>
  );
}
