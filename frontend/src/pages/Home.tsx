import { CtaBand, Faq, PackageCard, TechQuote, WorkCard } from '../components/Blocks';
import { Arrow } from '../components/Icons';
import { Hero } from '../components/Hero';
import { IndustryNavigator } from '../components/IndustryNavigator';
import { COMPANY, CONTENT, DIVISIONS } from '../lib/content';
import { useReveal, useScrollToHash, useScrollWords, useTitle } from '../lib/hooks';
import { Link } from '../lib/router';
import { asset } from '../three/quality';

/** Every service name, alternating Tech and Media, for the moving band under the hero. */
const SERVICES = DIVISIONS.flatMap((d) => d.services.map((s) => ({ label: s.title, id: d.id, color: d.color })));

function Marquee() {
  // Two rows moving in opposite directions; the second row is outlined.
  const row = [...SERVICES, ...SERVICES];
  return (
    <div className="mq" aria-hidden="true">
      {[0, 1].map((r) => (
        <div className={`mq-row${r ? ' mq-row--rev' : ''}`} key={r}>
          <div className="mq-track">
            {[...row, ...row].map((s, i) => (
              <span className={`mq-item${i % 2 ? ' serif' : ''}`} key={i}>
                {s.label}
                <i className={`mq-mark mq-mark--${s.id}`} style={{ background: s.color }} />
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** A big statement whose words light up one by one as you scroll past. */
function Statement() {
  const ref = useScrollWords<HTMLParagraphElement>();
  const words = COMPANY.statement.split(' ');
  return (
    <section id="about" className="section statement-section" aria-label="Who we are">
      <div className="container">
        <span className="kicker">Who we are</span>
        <p ref={ref} className="statement" aria-label={COMPANY.statement}>
          {words.map((w, i) => (
            <span key={i} aria-hidden="true">
              {w}{' '}
            </span>
          ))}
        </p>
        <Link to="/about" className="text-link statement-more">
          Meet the team <Arrow size={16} />
        </Link>
      </div>
    </section>
  );
}

export default function Home() {
  useTitle(`${COMPANY.name} | ${COMPANY.tagline}`);
  useReveal();
  useScrollToHash();
  const featured = CONTENT.work.filter((w) => w.featured).slice(0, 3);

  return (
    <>
      <Hero />
      <IndustryNavigator />
      <Marquee />
      <Statement />

      <section id="services" className="section section--tight-top">
        <div className="container">
          <div className="section-head section-head--split reveal">
            <h2 className="two-tone">
              <span>What we do.</span> Two crafts, <span className="serif">one team.</span>
            </h2>
            <p className="lead">
              Each side has its own specialists and its own process. Together they cover everything a brand needs
              to look good and work well online.
            </p>
          </div>
          <div className="dcards">
            {DIVISIONS.map((d, i) => (
              <Link key={d.id} to={`/${d.id}`} className="dcard reveal" data-division={d.id} style={{ ['--c' as string]: d.color }}>
                <div className="dcard-media">
                  <img src={asset(`renders/${d.id}.webp`)} alt="" loading="lazy" width={960} height={800} />
                </div>
                <div className="dcard-body">
                  <div className="dcard-top">
                    <span className="dcard-index">0{i + 1}</span>
                    <span className="arrow-chip" aria-hidden="true">
                      <Arrow size={18} />
                    </span>
                  </div>
                  <h3>
                    {d.name}
                    <span className="serif">.</span>
                  </h3>
                  <p className="dcard-short">{d.short}</p>
                  <ul className="dcard-list">
                    {d.services.map((s) => (
                      <li key={s.title}>{s.title}</li>
                    ))}
                  </ul>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--ink together">
        <div className="container">
          <div className="together-grid">
            <div className="together-copy reveal">
              <span className="kicker">Better together</span>
              <h2>
                One plan, one team, <span className="serif">no hand-offs.</span>
              </h2>
              <p className="lead">
                Most projects need both. Because our developers and our camera team sit together, your site and your
                content are planned as one thing, not stitched together at the end.
              </p>
              <Link to="/contact?service=combo" className="btn btn--light">
                {CONTENT.cta.label} <Arrow />
              </Link>
            </div>
            <div className="together-art reveal">
              <img src={asset('renders/both.webp')} alt="" loading="lazy" width={1120} height={800} />
            </div>
          </div>
          <ol className="combo-list">
            {CONTENT.combos.map((c, i) => (
              <li className="combo reveal" key={c.title}>
                <span className="combo-index">0{i + 1}</span>
                <h3>{c.title}</h3>
                <p>{c.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="work" className="section">
        <div className="container">
          <div className="section-head section-head--split reveal">
            <h2 className="two-tone">
              <span>Selected work.</span> Recent projects from <span className="serif">both sides.</span>
            </h2>
            <div>
              <Link to="/work" className="text-link">
                View all work <Arrow size={16} />
              </Link>
            </div>
          </div>
          <div className="work-grid work-grid--feature">
            {featured.map((w, i) => (
              <WorkCard key={w.title} item={w} index={i} />
            ))}
          </div>
        </div>
      </section>

      <section id="process" className="section section--paper">
        <div className="container">
          <div className="section-head reveal">
            <h2 className="two-tone">
              <span>How it works.</span> From first call to <span className="serif">finished work.</span>
            </h2>
          </div>
          <ol className="steps steps--big">
            {CONTENT.process.map((p) => (
              <li key={p.title} className="reveal">
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="packages" className="section">
        <div className="container">
          <div className="section-head section-head--split reveal">
            <h2 className="two-tone">
              <span>Packages.</span> Clear starting prices for <span className="serif">media.</span>
            </h2>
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

      <section id="faq" className="section section--paper">
        <div className="container faq-layout">
          <div className="section-head reveal" style={{ marginBottom: 0 }}>
            <span className="kicker">Questions</span>
            <h2>
              Good to know <span className="serif">before you call.</span>
            </h2>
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
