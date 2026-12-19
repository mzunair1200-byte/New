import { CtaBand, Faq, PackageCard, TechQuote, WorkCard } from '../components/Blocks';
import { Arrow, ServiceIcon } from '../components/Icons';
import { Stage } from '../components/Stage';
import { COMPANY, CONTENT, getDivision, type DivisionId } from '../lib/content';
import { useReveal, useTitle } from '../lib/hooks';
import { Link } from '../lib/router';

export default function Division({ id }: { id: DivisionId }) {
  const d = getDivision(id);
  useTitle(`${d.name}: ${d.short} | ${COMPANY.name}`);
  useReveal([id]);
  const work = CONTENT.work.filter((w) => w.division === id).slice(0, 3);
  const packages = CONTENT.packages.filter((p) => p.divisions.includes(id));
  const onColor = id === 'events' ? '' : 'on-dark';

  return (
    <>
      <section className={`division-hero ${onColor}`} data-division={id} style={{ background: d.color }}>
        <div className="container grid">
          <div className="copy">
            <span className="kicker">{d.name}</span>
            <h1>{d.headline}</h1>
            <p className="lead">{d.intro}</p>
            <div className="btn-row">
              <Link to={`/contact?service=${id}`} className={id === 'events' ? 'btn' : 'btn btn--light'}>
                {d.pricing === 'quote' ? 'Get a free quote' : CONTENT.cta.label} <Arrow />
              </Link>
              <Link to={`/work?filter=${id}`} className="btn btn--ghost" style={id === 'events' ? { borderColor: 'rgb(11 12 15 / 0.25)' } : { borderColor: 'rgb(255 255 255 / 0.35)' }}>
                See {d.name.toLowerCase()} work
              </Link>
            </div>
            <ul className="highlights">
              {d.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </div>
          <Stage focus={id} className="stage" />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head reveal">
            <span className="kicker" data-division={id}>Services</span>
            <h2>What {d.name.toLowerCase()} covers.</h2>
          </div>
          <div className={d.services.length === 4 ? 'grid-2' : 'grid-3'}>
            {d.services.map((s) => (
              <article key={s.title} className="service-card reveal">
                <ServiceIcon title={s.title} color={d.color} />
                <h3>{s.title}</h3>
                <p>{s.summary}</p>
                <ul className="check-list">
                  {s.deliverables.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--paper">
        <div className="container">
          <div className="section-head reveal">
            <span className="kicker" data-division={id}>Process</span>
            <h2>How a {d.name.toLowerCase()} project runs.</h2>
          </div>
          <ol className="steps">
            {d.process.map((p) => (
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
              <span className="kicker" data-division={id}>Work</span>
              <h2>{d.name} projects.</h2>
            </div>
            <div>
              <Link to={`/work?filter=${id}`} className="text-link">
                All {d.name.toLowerCase()} work <Arrow size={16} />
              </Link>
            </div>
          </div>
          <div className="work-grid">
            {work.map((w, i) => (
              <WorkCard key={w.title} item={w} index={i} />
            ))}
          </div>
        </div>
      </section>

      <section className="section section--paper">
        <div className="container">
          <div className="section-head reveal">
            <span className="kicker" data-division={id}>Pricing</span>
            <h2>{d.pricing === 'quote' ? 'A fixed quote, before any work starts.' : 'Packages that include ' + d.name.toLowerCase() + '.'}</h2>
          </div>
          {d.pricing === 'quote' ? (
            <TechQuote />
          ) : (
            <div className="grid-3">
              {packages.map((p) => (
                <PackageCard key={p.name} pkg={p} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container faq-layout">
          <div className="section-head reveal" style={{ marginBottom: 0 }}>
            <span className="kicker" data-division={id}>Questions</span>
            <h2>About {d.name.toLowerCase()}.</h2>
          </div>
          <div className="reveal">
            <Faq items={d.faqs} />
          </div>
        </div>
      </section>

      <CtaBand title={`Let's talk about your ${id === 'tech' ? 'project' : id === 'media' ? 'shoot' : 'event'}.`} />
    </>
  );
}
