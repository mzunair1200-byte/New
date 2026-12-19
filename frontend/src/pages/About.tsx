import { CtaBand, PlaceholderNote } from '../components/Blocks';
import { LogoMark } from '../components/Logo';
import { COMPANY, CONTENT, DIVISIONS, clean, isPlaceholder } from '../lib/content';
import { useReveal, useTitle } from '../lib/hooks';

export default function About() {
  useTitle(`About | ${COMPANY.name}`);
  useReveal();
  const a = CONTENT.about;
  const colors = DIVISIONS.map((d) => d.color);
  return (
    <>
      <section className="page-hero">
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
            <span className="kicker">What we stand for</span>
            <h2>How we work with every client.</h2>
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
            <span className="kicker">Team</span>
            <h2>The people you will work with.</h2>
          </div>
          <div className="grid-3">
            {a.team.map((m, i) => (
              <article key={i} className="team-card reveal">
                <div className="photo" style={{ background: colors[i % 3] }}>
                  <LogoMark size={64} ring={i === 2 ? '#0b0c0f' : '#ffffff'} />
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
