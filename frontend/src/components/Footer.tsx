import { COMPANY, CONTENT, DIVISIONS, clean, isPlaceholder } from '../lib/content';
import { Link } from '../lib/router';
import { INDUSTRIES, industryPath } from '../lib/industries';
import { Arrow } from './Icons';
import { Logo } from './Logo';

const SOCIAL_LABELS: Record<string, string> = {
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  github: 'GitHub',
  youtube: 'YouTube',
  tiktok: 'TikTok',
};

function ContactLine({ label, value, href }: { label: string; value: string; href?: string }) {
  if (isPlaceholder(value)) {
    return <span className="ph" title="Placeholder: add the real value in content/company.json">{label}: to add</span>;
  }
  return href ? <a href={href}>{value}</a> : <span>{value}</span>;
}

export function Footer() {
  const socials = Object.entries(COMPANY.social).filter(([, url]) => url);
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-top">
          <div>
            <Link to="/" className="brand" aria-label="Home">
              <Logo />
            </Link>
            <p>{COMPANY.description}</p>
            <Link to="/contact" className="btn btn--light">
              {CONTENT.cta.label} <Arrow />
            </Link>
          </div>
          <nav className="footer-col" aria-label="Divisions">
            <h2>Divisions</h2>
            <ul>
              {DIVISIONS.map((d) => (
                <li key={d.id}>
                  <Link to={`/${d.id}`}>
                    <span className="nav-dot" style={{ background: d.color }} aria-hidden="true" />
                    {d.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav className="footer-col" aria-label="Company">
            <h2>Company</h2>
            <ul>
              <li><Link to="/work">Work</Link></li>
              <li><Link to="/packages">Packages</Link></li>
              <li><Link to="/about">About</Link></li>
              <li><Link to="/contact">Contact</Link></li>
            </ul>
          </nav>
          <div className="footer-col">
            <h2>Get in touch</h2>
            <ul>
              <li><ContactLine label="Email" value={COMPANY.email} href={`mailto:${COMPANY.email}`} /></li>
              <li><ContactLine label="Phone" value={COMPANY.phoneDisplay} /></li>
              <li>{isPlaceholder(COMPANY.location) ? <span className="ph" title="Placeholder: city">City: to add</span> : <span>{clean(COMPANY.location)}</span>}</li>
              {socials.map(([key, url]) => (
                <li key={key}>
                  <a href={url} target="_blank" rel="noreferrer">{SOCIAL_LABELS[key] ?? key}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <nav className="footer-industries" aria-label="Industries">
          <h2>Industries</h2>
          <ul>{INDUSTRIES.map((item) => <li key={item.id}><Link to={industryPath(item.id)}>{item.name}</Link></li>)}</ul>
        </nav>
        <div className="footer-word" aria-hidden="true">
          Tech × Media.
        </div>
        <div className="footer-bottom">
          <p>© {year} {COMPANY.name}. All rights reserved.</p>
          <p>{COMPANY.tagline}.</p>
        </div>
      </div>
    </footer>
  );
}
