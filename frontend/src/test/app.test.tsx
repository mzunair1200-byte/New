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
  ['/', /The website, the shoot and the event/],
  ['/tech', /Software that does real work/],
  ['/media', /Photo and video that make people stop scrolling/],
  ['/events', /Events that run smoothly/],
  ['/work', /Projects we are proud of/],
  ['/packages', /Simple packages/],
  ['/about', /Three crafts, one team/],
  ['/contact', /Tell us what you are planning/],
  ['/nope', /This page doesn't exist/],
];

describe('pages', () => {
  it.each(ROUTES)('renders %s', (path, heading) => {
    history.replaceState(null, '', path);
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeTruthy();
  });

  it('navigates client-side from the header', () => {
    render(<App />);
    act(() => {
      fireEvent.click(screen.getAllByRole('link', { name: /^Media$/ })[0]);
    });
    expect(window.location.pathname).toBe('/media');
    expect(screen.getByRole('heading', { level: 1, name: /Photo and video/ })).toBeTruthy();
  });

  it('pre-fills the contact form from the URL', () => {
    history.replaceState(null, '', '/contact?service=events&package=Event%20Story');
    render(<App />);
    expect((screen.getByLabelText(/^Service/) as HTMLSelectElement).value).toBe('events');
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
    const a = answerLocally([{ role: 'user', content: 'How much does a wedding decor package cost?' }]);
    expect(a.suggestQuote).toBe(true);
    expect(a.division).toBe('events');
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
