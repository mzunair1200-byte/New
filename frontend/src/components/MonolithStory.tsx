/**
 * The content track of the Monolith. It is ordinary accessible HTML above
 * the live 3D scene, not a set of extra textures or a second WebGL canvas.
 * The camera and chapter boundaries consume the same normalized progress.
 */
import { CONTENT, getDivision, isPlaceholder } from '../lib/content';
import { Link } from '../lib/router';
import { Arrow } from './Icons';
import { SectionLink } from './SectionLink';

export type MonolithChapter = 'intro' | 'technology' | 'media' | 'work';

export function chapterAt(progress: number): MonolithChapter {
  if (progress < 0.26) return 'intro';
  if (progress < 0.50) return 'technology';
  if (progress < 0.74) return 'media';
  return 'work';
}

const CHAPTERS = [
  { id: 'technology', label: 'Technology' },
  { id: 'media', label: 'Media' },
  { id: 'work', label: 'Work' },
] as const;

function DivisionChapter({ chapter }: { chapter: 'technology' | 'media' }) {
  const tech = chapter === 'technology';
  const division = getDivision(tech ? 'tech' : 'media');
  return (
    <>
      <p className="monolith-story-kicker">{tech ? 'Technology' : 'Media'}</p>
      <h2>{tech ? 'Engineered to work.' : 'Made to be seen.'}</h2>
      <ul className="monolith-story-services">
        {division.services.map((service) => <li key={service.title}>{service.title}</li>)}
      </ul>
      <Link to={`/${division.id}`} className="monolith-story-link">
        {tech ? 'Explore technology' : 'Explore media'} <Arrow size={18} />
      </Link>
    </>
  );
}

function WorkChapter() {
  const real = CONTENT.work.filter((item) => !item.placeholder && !isPlaceholder(item.title));
  const featured = real.find((item) => item.featured && item.image && !isPlaceholder(item.image))
    ?? real.find((item) => item.featured)
    ?? real[0];
  const hasCover = featured && featured.image && !isPlaceholder(featured.image);
  return (
    <>
      <p className="monolith-story-kicker">Our work</p>
      <h2>Ideas into reality.</h2>
      {featured ? (
        <div className="monolith-story-project">
          {hasCover && (
            <img src={featured.image} alt="" loading="lazy" decoding="async" />
          )}
          <div>
            <p className="monolith-story-kind">{featured.kind}</p>
            <h3>{featured.title}</h3>
          </div>
        </div>
      ) : (
        <p className="monolith-story-description">
          Digital products, automation and visual storytelling — built around the problem.
        </p>
      )}
      <SectionLink id="work" className="monolith-story-link">Explore our work <Arrow size={18} /></SectionLink>
    </>
  );
}

export function MonolithStory({ chapter }: { chapter: MonolithChapter }) {
  if (chapter === 'intro') return null;
  return (
    <div className="monolith-story" data-chapter={chapter}>
      <div className="container monolith-story-layout">
        <section key={chapter} className="monolith-story-panel" aria-label={`${chapter} preview`}>
          <div className="monolith-story-content">
            {chapter === 'work' ? <WorkChapter /> : <DivisionChapter chapter={chapter} />}
          </div>
          <ol className="monolith-story-track" aria-label="Story progress">
            {CHAPTERS.map((item) => (
              <li key={item.id} aria-current={chapter === item.id ? 'step' : undefined}>{item.label}</li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
