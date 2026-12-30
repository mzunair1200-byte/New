import { useEffect, useRef } from 'react';
import { ChatWidget } from './components/ChatWidget';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { COMPANY } from './lib/content';
import { industryForRoute } from './lib/industries';
import { RouterProvider, useRouter } from './lib/router';
import { startSmoothScroll } from './lib/scroll';
import About from './pages/About';
import Contact from './pages/Contact';
import Division from './pages/Division';
import Home from './pages/Home';
import IndustryPage from './pages/IndustryPage';
import NotFound from './pages/NotFound';
import Packages from './pages/Packages';
import Work from './pages/Work';

/** Shown in development and preview builds while content is still being filled in. */
const SHOW_PREVIEW_BANNER = (import.meta.env.DEV || import.meta.env.MODE === 'artifact') && COMPANY.nameIsPlaceholder;

function Page() {
  const { page } = useRouter();
  const industry = industryForRoute(page);
  if (industry) return <IndustryPage key={industry.id} industry={industry} />;
  switch (page) {
    case 'home':
      return <Home />;
    case 'tech':
    case 'media':
      return <Division key={page} id={page} />;
    case 'work':
      return <Work />;
    case 'packages':
      return <Packages />;
    case 'about':
      return <About />;
    case 'contact':
      return <Contact />;
    default:
      return <NotFound />;
  }
}

/**
 * After moving to another page, put keyboard and screen-reader focus at the
 * start of the new content (not left on a link that no longer exists).
 * Skipped on first load so the browser starts at the top as usual.
 */
function FocusOnNavigate() {
  const { page } = useRouter();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [page]);
  return null;
}

export default function App() {
  useEffect(() => startSmoothScroll(), []);
  return (
    <RouterProvider>
      <FocusOnNavigate />
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>
        Skip to content
      </a>
      {SHOW_PREVIEW_BANNER && (
        <div className="preview-banner">
          Preview build: items with a dashed yellow outline are placeholders (company name, contact details, prices, team, portfolio).
        </div>
      )}
      <Header />
      <main id="main" tabIndex={-1}>
        <Page />
      </main>
      <Footer />
      <ChatWidget />
    </RouterProvider>
  );
}
