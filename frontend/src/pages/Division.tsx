import { CtaBand, Faq, PackageCard, TechQuote, WorkCard } from '../components/Blocks';
import { Arrow, ServiceIcon } from '../components/Icons';
import { Stage } from '../components/Stage';
import { COMPANY, CONTENT, getDivision, type DivisionId } from '../lib/content';
import { useDarkHeader, useReveal, useTitle } from '../lib/hooks';
import { Link } from '../lib/router';

export default function Division({ id }: { id: DivisionId }) {
  const d = getDivision(id);
  useTitle(`${d.name}: ${d.short} | ${COMPANY.name}`);
  useReveal([id]);
  const work = CONTENT.work.filter((w) => w.division === id).slice(0, 3);
  const packages = CONTENT.packages.filter((p) => p.divisions.includes(id));
  const hero = useDarkHeader<HTMLElement>();
  // Split the headline so its last two words can be the serif accent.
  const words = d.headline.split(' ');
  const lead = words.slice(0, -2).join(' ');
  const accent = words.slice(-2).join(' ');

  return (
    <>
      <section ref={hero} className="division-hero on-dark" data-division={id} style={{ ['--c' as string]: d.color }}>
        <div className="container grid">
          <div className="copy">
            <span className="kicker">{d.name}</span>
            <h1>
              {lead} <span className="serif">{accent}</span>
            </h1>
            <p className="lead">{d.intro}</p>
            <div className="btn-row">
              <Link to={`/contact?service=${id}`} className="btn btn--light">
                {d.pricing === 'quote' ? 'Get a free quote' : CONTENT.cta.label} <Arrow />
              </Link>
              <Link to={`/work?filter=${id}`} className="btn btn--ghost" style={{ borderColor: 'rgb(255 255 255 / 0.35)' }}>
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
            <h2 className="two-tone">
              <span>Services.</span> What {d.name.toLowerCase()} <span className="serif">covers.</span>
            </h2>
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
            <h2 className="two-tone">
              <span>Process.</span> How a {d.name.toLowerCase()} project <span className="serif">runs.</span>
            </h2>
          </div>
          <ol className="steps steps--big">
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
              <h2 className="two-tone">
                <span>Work.</span> {d.name} <span className="serif">projects.</span>
              </h2>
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

      <CtaBand title={`Let's talk about your ${id === 'tech' ? 'project' : 'shoot'}.`} />
    </>
  );
}
