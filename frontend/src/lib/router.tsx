/**
 * A tiny router (no dependency) with two modes:
 *
 * - "path" (default): real URLs like /tech and /contact?service=media.
 *   The build copies index.html into each route folder, so static hosts work.
 * - "hash": #tech, #contact. Used for self-contained previews where the page
 *   can't control the server. Query parameters are kept in memory instead.
 *
 * Pages link with <Link to="/tech">; the mode decides how the URL looks.
 */
import { scrollToTop } from './scroll';
import { INDUSTRY_ROUTES, type IndustryPageId } from './industries';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type AnchorHTMLAttributes, type ReactNode } from 'react';

export type PageId = 'home' | 'tech' | 'media' | 'work' | 'packages' | 'about' | 'contact' | 'notfound' | IndustryPageId;

const PAGES: PageId[] = ['tech', 'media', 'work', 'packages', 'about', 'contact', ...INDUSTRY_ROUTES];
const MODE = import.meta.env.VITE_ROUTER === 'hash' ? 'hash' : 'path';
/** "path" or "hash" (see the comment at the top). */
export const ROUTER_MODE: 'path' | 'hash' = MODE;
const BASE = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');

interface Location {
  page: PageId;
  params: URLSearchParams;
}

/** Query params for hash mode, where the URL can't carry them. */
let memoryParams = new URLSearchParams();

function pageFromName(name: string): PageId {
  if (!name) return 'home';
  return (PAGES as string[]).includes(name) ? (name as PageId) : 'notfound';
}

function readLocation(): Location {
  if (MODE === 'hash') {
    const name = window.location.hash.replace(/^#/, '');
    return { page: pageFromName(name), params: memoryParams };
  }
  let path = window.location.pathname;
  if (BASE && path.startsWith(BASE)) path = path.slice(BASE.length);
  const name = path.replace(/^\/+|\/+$/g, '').replace(/(?:^|\/)index\.html$/, '').replace(/\/+$/, '');
  return { page: pageFromName(name), params: new URLSearchParams(window.location.search) };
}

/** Turn an app path ("/contact?service=tech") into an href for the current mode. */
export function toHref(to: string): string {
  const [path, query = ''] = to.split('?');
  const name = path.replace(/^\/+|\/+$/g, '');
  if (MODE === 'hash') return name ? `#${name}` : '#';
  return `${BASE}/${name}${query ? `?${query}` : ''}`;
}

interface RouterValue extends Location {
  navigate: (to: string) => void;
}

const RouterContext = createContext<RouterValue | null>(null);

export function RouterProvider({ children }: { children: ReactNode }) {
  const [loc, setLoc] = useState<Location>(() => readLocation());

  useEffect(() => {
    const onChange = () => setLoc(readLocation());
    window.addEventListener('popstate', onChange);
    window.addEventListener('hashchange', onChange);
    return () => {
      window.removeEventListener('popstate', onChange);
      window.removeEventListener('hashchange', onChange);
    };
  }, []);

  const navigate = useCallback((to: string) => {
    const [, query = ''] = to.split('?');
    if (MODE === 'hash') {
      memoryParams = new URLSearchParams(query);
      // Setting location.hash (not pushState) works even inside sandboxed preview frames.
      const target = toHref(to).replace(/^#/, '');
      if (window.location.hash.replace(/^#/, '') !== target) window.location.hash = target;
    } else {
      history.pushState(null, '', toHref(to));
    }
    setLoc(readLocation());
    scrollToTop();
  }, []);

  const value = useMemo(() => ({ ...loc, navigate }), [loc, navigate]);
  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function useRouter(): RouterValue {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error('useRouter must be used inside <RouterProvider>');
  return ctx;
}

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { to: string };

/** Internal link: renders a real href (works without JS, opens in new tabs) and navigates client-side. */
export function Link({ to, onClick, children, ...rest }: LinkProps) {
  const { navigate, page } = useRouter();
  const target = pageFromName(to.split('?')[0].replace(/^\/+|\/+$/g, ''));
  return (
    <a
      href={toHref(to)}
      aria-current={target === page && target !== 'home' ? 'page' : undefined}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        navigate(to);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
