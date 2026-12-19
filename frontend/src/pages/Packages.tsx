import { CtaBand, Faq, PackageCard, TechQuote } from '../components/Blocks';
import { COMPANY, CONTENT } from '../lib/content';
import { useReveal, useTitle } from '../lib/hooks';

export default function Packages() {
  useTitle(`Packages | ${COMPANY.name}`);
  useReveal();
  const pricingFaqs = CONTENT.faqs.filter((f) => /price|hire/i.test(f.q)).concat(
    CONTENT.divisions.flatMap((d) => d.faqs).filter((f) => /deposit|raw|travel/i.test(f.q)),
  );
  return (
    <>
      <section className="page-hero">
        <div className="container inner">
          <span className="kicker">Packages</span>
          <h1>Simple packages. Honest prices.</h1>
          <p className="lead">Media and events come in fixed bundles you can adjust. Software is different for everyone, so tech projects get a fixed quote after a free call.</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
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
            <span className="kicker">Pricing questions</span>
            <h2>Before you book.</h2>
          </div>
          <div className="reveal">
            <Faq items={pricingFaqs} />
          </div>
        </div>
      </section>
      <div style={{ paddingTop: 'var(--section)' }}>
        <CtaBand title="Not sure which package fits?" text="Tell us your date, guest count and budget, and we'll suggest the right mix." />
      </div>
    </>
  );
}
