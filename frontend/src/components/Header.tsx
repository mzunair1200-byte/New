import { useEffect, useState } from 'react';
import { CONTENT } from '../lib/content';
import { useActiveSection } from '../lib/hooks';
import { Link, useRouter } from '../lib/router';
import { scrollToTop } from '../lib/scroll';
import { Logo } from './Logo';
import { Arrow } from './Icons';
import { SectionLink } from './SectionLink';

/**
 * The home page is one long page in this order; the header jumps between its
 * sections and highlights the one being read. Detail pages (/tech, /work, ...)
 * are reached from those sections and from the footer.
 */
export const SECTIONS = [
  { id: 'industries', label: 'Industries' },
  { id: 'about', label: 'About' },
  { id: 'services', label: 'Services' },
  { id: 'work', label: 'Work' },
  { id: 'process', label: 'Process' },
  { id: 'packages', label: 'Packages' },
  { id: 'faq', label: 'FAQ' },
];
const SECTION_IDS = SECTIONS.map((s) => s.id);

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { page } = useRouter();
  const active = useActiveSection(SECTION_IDS, page === 'home');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the mobile menu on navigation and on Escape; lock scrolling while open.
  useEffect(() => setOpen(false), [page]);
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onResize = () => { if (window.innerWidth > 1080) setOpen(false); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}${open ? ' menu-open' : ''}`}>
      <div className="container bar">
        <Link
          to="/"
          className="brand"
          aria-label="Home"
          onClick={(e) => {
            // Already home: the logo takes you back to the top.
            if (page === 'home') {
              e.preventDefault();
              setOpen(false);
              if (window.location.hash) history.replaceState(null, '', window.location.pathname);
              scrollToTop();
            }
          }}
        >
          <Logo />
        </Link>
        <nav className={`nav${open ? ' is-open' : ''}`} aria-label="Main" data-lenis-prevent>
          <ul id="nav-list" className="nav-list">
            {SECTIONS.map((item) => (
              <li key={item.id}>
                <SectionLink
                  id={item.id}
                  aria-current={active === item.id ? 'location' : undefined}
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </SectionLink>
              </li>
            ))}
            <li className="nav-cta-mobile">
              <Link to="/contact" className="btn" onClick={() => setOpen(false)}>
                {CONTENT.cta.label}
              </Link>
            </li>
          </ul>
        </nav>
        <Link to="/contact" className="btn btn--sm header-cta">
          {CONTENT.cta.short} <Arrow size={15} />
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
