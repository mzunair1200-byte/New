import { useState } from 'react';
import { INDUSTRIES, industryPath, type IndustryId } from '../lib/industries';
import { Link } from '../lib/router';
import { Arrow } from './Icons';

export function IndustryNavigator() {
  const [selected, setSelected] = useState<IndustryId>('healthcare');
  const industry = INDUSTRIES.find((item) => item.id === selected)!;
  return (
    <section id="industries" className="industry-index" aria-labelledby="industry-index-heading">
      <div className="container">
        <div className="industry-index-intro reveal">
          <div>
            <p className="industry-kicker">Industries</p>
            <h2 id="industry-index-heading">Built around<br />your industry.</h2>
          </div>
          <p>Different challenges. The right technology for each.</p>
        </div>
        <div className="industry-index-layout reveal">
          <nav className="industry-index-list" aria-label="Industry pages">
            {INDUSTRIES.map((item) => (
              <Link key={item.id} to={industryPath(item.id)} data-selected={selected === item.id}
                onMouseEnter={() => setSelected(item.id)} onFocus={() => setSelected(item.id)}>
                <span>{item.name}</span><Arrow size={22} />
              </Link>
            ))}
          </nav>
          <div className="industry-index-preview" data-industry={industry.id}>
            {INDUSTRIES.map((item) => (
              <div key={item.id} className="industry-preview-layer" data-industry={item.id}
                data-active={selected === item.id} aria-hidden={selected !== item.id} inert={selected !== item.id}>
                <p className="industry-preview-name">{item.name}</p>
                <h3>{item.headline}</h3>
                <p>{item.summary}</p>
                <ul>{item.capabilities.map((capability) => <li key={capability}>{capability}</li>)}</ul>
                <Link to={industryPath(item.id)} className="industry-preview-link">
                  Explore {item.name} <Arrow size={18} />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
