import { useEffect } from 'react';
import { Arrow } from '../components/Icons';
import { IndustryHealthcare } from '../components/IndustryHealthcare';
import { IndustryConcept } from '../components/IndustryConcepts';
import { IndustryHeroVisual } from '../components/IndustryHeroVisual';
import { SectionLink } from '../components/SectionLink';
import { COMPANY } from '../lib/content';
import { INDUSTRIES, industryContact, industryPath, type Industry } from '../lib/industries';
import { useDarkHeader, useReveal, useTitle } from '../lib/hooks';
import { INDUSTRY_STORIES } from '../lib/industryStories';
import { scrollToId } from '../lib/scroll';
import { Link } from '../lib/router';

export default function IndustryPage({ industry }: { industry: Industry }) {
  useTitle(`${industry.name} technology solutions | ${COMPANY.name}`);
  useReveal();
  const hero = useDarkHeader<HTMLElement>();
  const story = INDUSTRY_STORIES[industry.id];
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!meta) return;
    const previous = meta.content;
    meta.content = industry.summary;
    return () => { meta.content = previous; };
  }, [industry]);

  return (
    <article className="industry-page" data-industry={industry.id}>
      <section ref={hero} className="page-hero industry-page-hero">
        <div className="container industry-hero-layout">
          <div className="industry-hero-copy">
            <SectionLink id="industries" className="industry-back">← All industries</SectionLink>
            <p className="industry-kicker">{industry.name}</p>
            <h1>{industry.headline}</h1>
            <p className="industry-page-lead">{industry.summary}</p>
            <p className="industry-audience">{story.audience}</p>
            <div className="industry-hero-actions">
              <Link to={industryContact(industry)} className="btn btn--grad">Discuss your project <Arrow size={18} /></Link>
              <button type="button" className="industry-demo-link" onClick={() => scrollToId('industry-demo')}>Try the demo ↓</button>
            </div>
          </div>
          <IndustryHeroVisual id={industry.id} />
        </div>
      </section>
      <section className="industry-capabilities">
        <div className="container industry-capabilities-content">
          <div className="industry-capabilities-heading reveal">
            <div>
              <p className="industry-kicker">What we can build</p>
              <h2>{story.focus}</h2>
            </div>
            <p>Potential solutions designed around your product, team and existing systems.</p>
          </div>
          <div className="industry-opportunities reveal">
            {story.opportunities.map((opportunity) => (
              <article key={opportunity.title} className="industry-opportunity">
                <h3>{opportunity.title}</h3>
                <p>{opportunity.intent}</p>
                <ul>{opportunity.outputs.map((output) => <li key={output}>{output}</li>)}</ul>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="industry-concept-section">
        <div className="container industry-concept-intro">
          <div><p className="industry-kicker">Interactive concept</p><h2>{industry.concept}</h2></div>
          <p>Explore a simplified example of a possible digital workflow. It uses fictional data and does not connect to a live service.</p>
        </div>
        {industry.id === 'healthcare' ? <IndustryHealthcare embedded /> : (
          <div className="container"><IndustryConcept id={industry.id} /></div>
        )}
      </section>
      <section className="industry-page-end">
        <div className="container">
          <div className="industry-approach">
            <div><p className="industry-kicker">Our approach</p><h2>Start with the real workflow.</h2></div>
            <p>{story.approach}</p>
          </div>
          <Link to={industryContact(industry)} className="btn btn--grad">Start a project <Arrow size={18} /></Link>
          <nav className="industry-related" aria-label="Other industries">
            {INDUSTRIES.filter((item) => item.id !== industry.id).map((item) => (
              <Link key={item.id} to={industryPath(item.id)}>{item.name}<Arrow size={16} /></Link>
            ))}
          </nav>
        </div>
      </section>
    </article>
  );
}
