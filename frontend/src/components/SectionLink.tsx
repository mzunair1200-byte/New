/**
 * A link to a section of the home page (#about, #services, ...).
 *
 * On the home page it glides there and updates the address bar, so the link
 * can be shared. From any other page it goes home first; the home page then
 * reads the #id and scrolls to it (see useScrollToHash).
 */
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { ROUTER_MODE, toHref, useRouter } from '../lib/router';
import { scrollToId } from '../lib/scroll';

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { id: string; children: ReactNode };

/** The href for a home section: "/#work" in path mode. In hash previews "#" is the router's, so it points home. */
export function sectionHref(id: string): string {
  const home = toHref('/');
  return ROUTER_MODE === 'hash' ? home : `${home.replace(/\/$/, '')}/#${id}`;
}

export function SectionLink({ id, children, onClick, ...rest }: Props) {
  const { page, navigate } = useRouter();
  return (
    <a
      href={sectionHref(id)}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        if (page === 'home') {
          if (ROUTER_MODE === 'path') history.replaceState(null, '', sectionHref(id));
          // Next frame: lets a just-closed mobile menu release the scroll lock first.
          requestAnimationFrame(() => scrollToId(id));
        } else if (ROUTER_MODE === 'path') {
          navigate('/');
          // Runs before React renders the home page, which then scrolls to the hash.
          history.replaceState(null, '', sectionHref(id));
        } else {
          navigate('/');
          window.setTimeout(() => scrollToId(id, true), 60);
        }
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
