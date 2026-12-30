/**
 * Smoke tests: every page renders without crashing, navigation works, and the
 * in-browser assistant gives grounded answers. 3D is skipped (no WebGL in jsdom),
 * which also exercises the static fallback.
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import App from '../App';
import { answerLocally } from '../lib/assistantLocal';

beforeAll(() => {
  // jsdom lacks these browser APIs. No WebGL either, so the 3D falls back to SVG.
  HTMLCanvasElement.prototype.getContext = (() => null) as never;
  window.scrollTo = () => {};
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as never;
  class IO {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  (window as unknown as { IntersectionObserver: unknown }).IntersectionObserver = IO;
  Element.prototype.scrollTo = () => {};
});

afterEach(() => {
  cleanup();
  history.replaceState(null, '', '/');
});

const ROUTES: [string, RegExp][] = [
  ['/', /Built for what’s next/],
  ['/tech', /Software that does real work/],
  ['/media', /Photo and video that make people stop scrolling/],
  ['/work', /Projects we are proud of/],
  ['/packages', /Simple packages/],
  ['/about', /Two crafts, one team/],
  ['/contact', /Tell us what you are planning/],
  ['/industries/healthcare', /Care, connected/],
  ['/industries/fintech', /Clarity in every transaction/],
  ['/industries/ai-saas', /Intelligence at work/],
  ['/industries/enterprise', /Operations, in sync/],
  ['/industries/ecommerce', /From discovery to delivery/],
  ['/industries/healthcare/index.html', /Care, connected/],
  ['/industries/not-real', /This page doesn't exist/],
  ['/nope', /This page doesn't exist/],
];

describe('pages', () => {
  it.each(ROUTES)('renders %s', (path, heading) => {
    history.replaceState(null, '', path);
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeTruthy();
  });

  it('keeps the static hero useful without rendering fake proof metrics', () => {
    render(<App />);
    const hero = screen.getByRole('region', { name: 'Introduction' });
    expect(hero.classList.contains('hero--static')).toBe(true);
    expect(hero.querySelector('.hero-stats')).toBeNull();
    expect(hero.querySelector('a[href="/contact"]')).toBeTruthy();
    expect(hero.querySelector('a[href="/#work"]')).toBeTruthy();
  });

  it('uses the Monolith by default and retains the portal preview', () => {
    render(<App />);
    const home = screen.getByRole('region', { name: 'Introduction' });
    expect(home.classList.contains('hero--monolith')).toBe(true);
    expect(home.classList.contains('hero--spatial')).toBe(true);
    expect(home.classList.contains('hero--static')).toBe(true);
    expect(home.querySelector('.hero-still')?.getAttribute('src')).toContain('kode-monolith.webp');
    cleanup();
    history.replaceState(null, '', '/?scene=portal');
    render(<App />);
    const preview = screen.getByRole('region', { name: 'Introduction' });
    expect(preview.classList.contains('hero--monolith')).toBe(false);
    expect(preview.classList.contains('hero--spatial')).toBe(false);
    expect(preview.classList.contains('hero--static')).toBe(true);
    expect(preview.querySelector('.hero-still')?.getAttribute('src')).toContain('portal.webp');
  });

  it('retains the previous Monolith chapter experience as a comparison preview', () => {
    history.replaceState(null, '', '/?experience=classic');
    render(<App />);
    const hero = screen.getByRole('region', { name: 'Introduction' });
    expect(hero.classList.contains('hero--monolith')).toBe(true);
    expect(hero.classList.contains('hero--spatial')).toBe(false);
  });

  it('navigates client-side to a division page', () => {
    render(<App />);
    act(() => {
      fireEvent.click(screen.getAllByRole('link', { name: /^Media$/ })[0]);
    });
    expect(window.location.pathname).toBe('/media');
    expect(screen.getByRole('heading', { level: 1, name: /Photo and video/ })).toBeTruthy();
  });

  it('header links jump to home sections, from any page', () => {
    history.replaceState(null, '', '/about');
    render(<App />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(screen.getByRole('link', { name: 'Industries' }).getAttribute('href')).toBe('/#industries');
    const work = Array.from(nav.querySelectorAll('a')).find((a) => a.textContent === 'Work')!;
    expect(work.getAttribute('href')).toBe('/#work');
    act(() => {
      fireEvent.click(work);
    });
    expect(window.location.pathname).toBe('/');
    expect(window.location.hash).toBe('#work');
    for (const id of ['industries', 'about', 'services', 'work', 'process', 'packages', 'faq']) {
      expect(document.getElementById(id)).toBeTruthy();
    }
  });

  it('pre-fills the contact form from the URL', () => {
    history.replaceState(null, '', '/contact?service=media&package=Brand%20Content');
    render(<App />);
    expect((screen.getByLabelText(/^Service/) as HTMLSelectElement).value).toBe('media');
  });

  it('shows validation errors on an empty contact form', () => {
    history.replaceState(null, '', '/contact');
    render(<App />);
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Send enquiry' }));
    });
    expect(screen.getByText('Please enter your name.')).toBeTruthy();
    expect(screen.getByText('Choose a service.')).toBeTruthy();
  });
});

describe('local assistant', () => {
  it('greets and lists the divisions', () => {
    const a = answerLocally([{ role: 'user', content: 'Hi' }]);
    expect(a.intent).toBe('greeting');
    expect(a.text).toMatch(/Tech/);
  });

  it('answers from the content and offers a quote on buying intent', () => {
    const a = answerLocally([{ role: 'user', content: 'How much does a brand photo package cost?' }]);
    expect(a.suggestQuote).toBe(true);
    expect(a.division).toBe('media');
    expect(a.text.length).toBeGreaterThan(40);
  });

  it('understands Roman Urdu keywords', () => {
    const a = answerLocally([{ role: 'user', content: 'shaadi ki photography kitne ki hai' }]);
    expect(a.suggestQuote).toBe(true);
  });

  it('stays on topic', () => {
    const a = answerLocally([{ role: 'user', content: 'Who won the cricket match yesterday?' }]);
    expect(a.intent).toBe('off_topic');
  });
});
