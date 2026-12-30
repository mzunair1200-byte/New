/**
 * Exercise the loading lifecycle without a real GPU. MonolithScene is mocked
 * so readiness is completely controlled, not based on a timed animation.
 */
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Hero, SCENE_TIMEOUT_MS } from '../components/Hero';
import { RouterProvider } from '../lib/router';
import { hasWebGL, prefersReducedMotion } from '../lib/webgl';

vi.mock('../lib/webgl', () => ({
  hasWebGL: vi.fn(() => true),
  prefersReducedMotion: vi.fn(() => false),
}));
vi.mock('../three/quality', () => ({
  detectQuality: () => 'low',
  asset: (path: string) => '/' + path,
}));
vi.mock('../lib/scroll', () => ({
  scrollToTop: vi.fn(),
  scrollToId: vi.fn(),
}));
vi.mock('../three/MonolithScene', () => ({
  default: ({ onReady }: { onReady: () => void }) =>
    <button type="button" onClick={onReady}>Mock scene ready</button>,
}));

function renderHero() {
  render(<RouterProvider><Hero /></RouterProvider>);
  return screen.getByRole('region', { name: 'Introduction' });
}

beforeEach(() => {
  vi.mocked(hasWebGL).mockReturnValue(true);
  vi.mocked(prefersReducedMotion).mockReturnValue(false);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('hero scene readiness', () => {
  it('reveals usable content after scene readiness and the short brand entrance', async () => {
    const hero = renderHero();
    expect(hero.querySelector('h1')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain('Preparing experience');
    expect(hero.querySelector('.hero-ui')?.hasAttribute('inert')).toBe(true);
    const readyButton = await screen.findByRole('button', { name: 'Mock scene ready' });
    fireEvent.click(readyButton);
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull(), { timeout: 1500 });
    expect(hero.querySelector('.hero-ui')?.hasAttribute('inert')).toBe(false);
    expect(hero.querySelector('.scene-layer.is-ready')).toBeTruthy();
    expect(hero.classList.contains('hero--static')).toBe(false);
  });

  it('does not mistake an early scroll inside the pinned hero for readiness', () => {
    const hero = renderHero();
    vi.spyOn(hero, 'getBoundingClientRect').mockReturnValue({
      x: 0, y: -80, top: -80, bottom: 1600, left: 0, right: 1200,
      width: 1200, height: 1680, toJSON: () => ({}),
    });
    fireEvent.scroll(window);
    expect(screen.getByRole('status').textContent).toContain('Preparing experience');
    expect(hero.classList.contains('hero--loading')).toBe(true);
  });

  it('immediately uses the still when visitors skip 3D', () => {
    const hero = renderHero();
    fireEvent.click(screen.getByRole('button', { name: 'Continue without 3D' }));
    expect(screen.queryByRole('status')).toBeNull();
    expect(hero.classList.contains('hero--static')).toBe(true);
    expect(hero.querySelector('.scene-layer')).toBeNull();
  });

  it('falls back to the still if readiness never arrives', () => {
    vi.useFakeTimers();
    const hero = renderHero();
    act(() => { vi.advanceTimersByTime(SCENE_TIMEOUT_MS); });
    expect(screen.queryByRole('status')).toBeNull();
    expect(hero.classList.contains('hero--static')).toBe(true);
    expect(hero.querySelector('.scene-layer')).toBeNull();
  });

  it('skips loading when WebGL is unavailable', () => {
    vi.mocked(hasWebGL).mockReturnValue(false);
    const hero = renderHero();
    expect(hero.classList.contains('hero--static')).toBe(true);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('skips loading when reduced motion is requested', () => {
    vi.mocked(prefersReducedMotion).mockReturnValue(true);
    const hero = renderHero();
    expect(hero.classList.contains('hero--static')).toBe(true);
    expect(screen.queryByRole('status')).toBeNull();
  });
});
