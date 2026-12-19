import { useEffect, useState } from 'react';
import { CONTENT, DIVISIONS } from '../lib/content';
import { Link, useRouter } from '../lib/router';
import { Logo } from './Logo';

const NAV = [
  ...DIVISIONS.map((d) => ({ label: d.name, to: `/${d.id}`, color: d.color })),
  { label: 'Work', to: '/work', color: '' },
  { label: 'Packages', to: '/packages', color: '' },
  { label: 'About', to: '/about', color: '' },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { page } = useRouter();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the mobile menu on navigation and on Escape; lock scrolling while open.
  useEffect(() => setOpen(false), [page]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}${open ? ' menu-open' : ''}`}>
      <div className="container bar">
        <Link to="/" className="brand" aria-label="Home">
          <Logo />
        </Link>
        <nav className={`nav${open ? ' is-open' : ''}`} aria-label="Main" data-lenis-prevent>
          <ul id="nav-list" className="nav-list">
            {NAV.map((item) => (
              <li key={item.to}>
                <Link to={item.to}>
                  {item.color && <span className="nav-dot" style={{ background: item.color }} aria-hidden="true" />}
                  {item.label}
                </Link>
              </li>
            ))}
            <li className="nav-cta-mobile">
              <Link to="/contact" className="btn">
                {CONTENT.cta.label}
              </Link>
            </li>
          </ul>
        </nav>
        <Link to="/contact" className="btn btn--sm header-cta">
          {CONTENT.cta.label}
        </Link>
        <button
          className="menu-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="nav-list"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
          <span className="bars" aria-hidden="true">
            <span />
            <span />
          </span>
        </button>
      </div>
    </header>
  );
}
