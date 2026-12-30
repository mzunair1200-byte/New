import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { chapterAt, MonolithStory } from '../components/MonolithStory';
import { CONTENT, getDivision } from '../lib/content';
import { RouterProvider } from '../lib/router';

afterEach(cleanup);

describe('Monolith story', () => {
  it.each([
    [0, 'intro'], [0.259, 'intro'], [0.26, 'technology'], [0.499, 'technology'],
    [0.5, 'media'], [0.739, 'media'], [0.74, 'work'], [1, 'work'],
  ] as const)('maps progress %s to %s in either scroll direction', (progress, chapter) => {
    expect(chapterAt(progress)).toBe(chapter);
  });

  it('reveals actual services and removes old chapter links when scrolling on', () => {
    const { rerender } = render(<RouterProvider><MonolithStory chapter="technology" /></RouterProvider>);
    for (const service of getDivision('tech').services) expect(screen.getByText(service.title)).toBeTruthy();
    expect(screen.getByRole('link', { name: /Explore technology/ }).getAttribute('href')).toBe('/tech');
    rerender(<RouterProvider><MonolithStory chapter="media" /></RouterProvider>);
    for (const service of getDivision('media').services) expect(screen.getByText(service.title)).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Explore technology/ })).toBeNull();
    expect(screen.getByRole('link', { name: /Explore media/ }).getAttribute('href')).toBe('/media');
    rerender(<RouterProvider><MonolithStory chapter="intro" /></RouterProvider>);
    expect(screen.queryByRole('link', { name: /Explore media/ })).toBeNull();
  });

  it('never promotes placeholder projects into the work chapter', () => {
    render(<RouterProvider><MonolithStory chapter="work" /></RouterProvider>);
    for (const item of CONTENT.work.filter((item) => item.placeholder)) {
      expect(screen.queryByText(item.title)).toBeNull();
    }
    expect(screen.getByRole('link', { name: /Explore our work/ }).getAttribute('href')).toBe('/#work');
  });
});
