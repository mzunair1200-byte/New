import { CtaBand, PlaceholderNote } from '../components/Blocks';
import { LogoMark } from '../components/Logo';
import { COMPANY, CONTENT, DIVISIONS, clean, isPlaceholder } from '../lib/content';
import { useDarkHeader, useReveal, useTitle } from '../lib/hooks';

export default function About() {
  useTitle(`About | ${COMPANY.name}`);
  useReveal();
  const a = CONTENT.about;
  const hero = useDarkHeader<HTMLElement>();
  const colors = DIVISIONS.map((d) => d.color);
  return (
    <>
      <section ref={hero} className="page-hero page-hero--dark">
        <div className="container inner">
          <span className="kicker">About</span>
          <h1>{a.headline}</h1>
          <p className="lead">{COMPANY.description}</p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container grid-2" style={{ alignItems: 'start' }}>
          <div className="reveal" style={{ display: 'grid', gap: 18 }}>
            <span className="kicker">Our story</span>
            <h2>Why we started.</h2>
          </div>
          <div className="reveal" style={{ display: 'grid', gap: 16 }}>
            {isPlaceholder(a.story) ? (
              <>
                <PlaceholderNote>Founding story to add</PlaceholderNote>
                <p className="lead ph" title="Placeholder: write the founding story in content/company.json">{clean(a.story)}</p>
              </>
            ) : (
              <p className="lead">{a.story}</p>
            )}
          </div>
        </div>
      </section>

      <section className="section section--ink">
        <div className="container">
          <div className="section-head reveal">
            <h2 className="two-tone">
              <span>What we stand for.</span> How we work with <span className="serif">every client.</span>
            </h2>
          </div>
          <div className="grid-3">
            {a.values.map((v) => (
              <article key={v.title} className="value-card reveal">
                <h3>{v.title}</h3>
                <p>{v.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head reveal">
            <h2 className="two-tone">
              <span>Team.</span> The people you will <span className="serif">work with.</span>
            </h2>
          </div>
          <div className="grid-3">
            {a.team.map((m, i) => (
              <article key={i} className="team-card reveal">
                <div className="photo" style={{ background: colors[i % colors.length] }}>
                  <LogoMark size={64} ring="#ffffff" />
                </div>
                {isPlaceholder(m.name) ? (
                  <h3 className="ph" title="Placeholder: team member name and photo">Name to add</h3>
                ) : (
                  <h3>{m.name}</h3>
                )}
                <p className="muted">{m.role}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
