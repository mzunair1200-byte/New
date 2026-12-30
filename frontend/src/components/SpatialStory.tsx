import { useState, type RefObject } from 'react';
import { CONTENT, getDivision, isPlaceholder } from '../lib/content';
import { Link } from '../lib/router';
import { STATIONS, type SpatialChapter } from '../three/spatialTimeline';
import { Arrow } from './Icons';
import { SectionLink } from './SectionLink';

function ServiceExhibit({ division }: { division: 'tech' | 'media' }) {
  const info = getDivision(division);
  const [selected, setSelected] = useState(0);
  const service = info.services[selected];
  return (
    <>
      <h2>{division === 'tech' ? 'Technology.' : 'Media.'}</h2>
      <p className="spatial-subtitle">{division === 'tech' ? 'Engineered to work.' : 'Made to be seen.'}</p>
      <div className="spatial-service-grid">
        {info.services.map((item, i) => (
          <button type="button" key={item.title} aria-pressed={selected === i} onClick={() => setSelected(i)}>
            <span>{item.title}</span><span aria-hidden="true">{selected === i ? '−' : '+'}</span>
          </button>
        ))}
      </div>
      <p className="spatial-detail" aria-live="polite">{service?.summary}</p>
      <Link className="spatial-link" to={`/${division}`}>Explore {division === 'tech' ? 'technology' : 'media'} <Arrow size={19} /></Link>
    </>
  );
}

const works = CONTENT.work.filter((item) => !item.placeholder && !isPlaceholder(item.title));

function WorkExhibit() {
  const [selected, setSelected] = useState(0);
  const item = works[selected];
  // Don't pass our own site off as portfolio work or show mock client projects.
  if (!item) return (
    <>
      <h2>Let's build something.</h2>
      <p className="spatial-subtitle">Have a project in mind?</p>
      <p className="spatial-detail">From digital products to visual storytelling, let’s talk about what you need.</p>
      <Link className="spatial-link" to="/contact">Start a project <Arrow size={19} /></Link>
    </>
  );
  return (
    <>
      <h2>Selected work.</h2>
      <div className="spatial-work">
        {item.image && !isPlaceholder(item.image) && (
          <img src={item.image} alt="" loading="lazy" decoding="async" />
        )}
        <div className="spatial-work-info">
          <p>{item.kind}</p>
          <h3>{item.title}</h3>
          {works.length > 1 && (
            <div className="spatial-work-controls">
              <button type="button" aria-label="Previous project" onClick={() => setSelected((selected + works.length - 1) % works.length)}>←</button>
              <span>{selected + 1} / {works.length}</span>
              <button type="button" aria-label="Next project" onClick={() => setSelected((selected + 1) % works.length)}>→</button>
            </div>
          )}
        </div>
      </div>
      <SectionLink className="spatial-link" id="work">Explore our work <Arrow size={19} /></SectionLink>
    </>
  );
}

/** React owns the accessible HTML; the actual camera projects each world
 * plane onto it through a ref. No React updates during camera motion. */
export function SpatialStory({ chapter, surface, onNavigate }: {
  chapter: SpatialChapter;
  surface: RefObject<HTMLDivElement | null>;
  onNavigate: (p: number) => void;
}) {
  return (
    <div className="spatial-story" ref={surface}>
      {STATIONS.slice(1).map(({ id }) => (
        <div key={id} className="spatial-plane" data-spatial-plane={id} aria-hidden={chapter !== id} inert={chapter !== id}>
          <section className="spatial-exhibit" aria-label={id === 'work' && !works.length ? 'Contact exhibit' : `${id} exhibit`}>
            {id === 'work' ? <WorkExhibit /> : <ServiceExhibit division={id === 'technology' ? 'tech' : 'media'} />}
          </section>
        </div>
      ))}
      <nav className="spatial-nav" aria-label="Explore the KODE experience">
        {STATIONS.map((station) => (
          <button key={station.id} type="button" data-spatial-nav={station.id} aria-current={chapter === station.id ? 'step' : undefined}
            onClick={() => onNavigate(station.scroll)}>{station.id === 'work' && !works.length ? 'Contact' : station.label}</button>
        ))}
      </nav>
    </div>
  );
}
