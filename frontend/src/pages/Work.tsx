import { useEffect, useState } from 'react';
import { CtaBand, WorkCard } from '../components/Blocks';
import { COMPANY, CONTENT, DIVISIONS, type DivisionId } from '../lib/content';
import { useReveal, useTitle } from '../lib/hooks';
import { useRouter } from '../lib/router';

type Filter = 'all' | DivisionId;

export default function Work() {
  useTitle(`Work | ${COMPANY.name}`);
  const { params } = useRouter();
  const initial = params.get('filter');
  const [filter, setFilter] = useState<Filter>(DIVISIONS.some((d) => d.id === initial) ? (initial as DivisionId) : 'all');
  useEffect(() => {
    const f = params.get('filter');
    if (f && DIVISIONS.some((d) => d.id === f)) setFilter(f as DivisionId);
  }, [params]);
  useReveal([filter]);

  const items = CONTENT.work.filter((w) => filter === 'all' || w.division === filter);
  const filters: { id: Filter; label: string; color?: string }[] = [
    { id: 'all', label: 'All work' },
    ...DIVISIONS.map((d) => ({ id: d.id as Filter, label: d.name, color: d.color })),
  ];

  return (
    <>
      <section className="page-hero">
        <div className="container inner">
          <span className="kicker">Work</span>
          <h1>Projects we are proud of.</h1>
          <p className="lead">Websites and AI tools, shoots and films, launches and celebrations. Filter by division to see one craft at a time.</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="filter-bar" role="group" aria-label="Filter work by division">
            {filters.map((f) => (
              <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                {f.color && <span className="nav-dot" style={{ background: f.color }} aria-hidden="true" />}
                {f.label}
              </button>
            ))}
          </div>
          <div className="work-grid" key={filter}>
            {items.map((w, i) => (
              <WorkCard key={w.title} item={w} index={i} />
            ))}
          </div>
        </div>
      </section>
      <CtaBand title="Want your project here next?" />
    </>
  );
}
