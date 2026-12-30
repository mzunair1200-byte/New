import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { IndustryConcept } from '../components/IndustryConcepts';
import { IndustryNavigator } from '../components/IndustryNavigator';
import { INDUSTRIES, INDUSTRY_ROUTES, industryForRoute, industryPath } from '../lib/industries';
import { RouterProvider } from '../lib/router';

afterEach(cleanup);

describe('industry pages', () => {
  it('registers five distinct nested routes and rejects unknown industries', () => {
    expect(new Set(INDUSTRY_ROUTES).size).toBe(5);
    for (const item of INDUSTRIES) expect(industryForRoute(industryPath(item.id).slice(1))).toBe(item);
    expect(industryForRoute('industries/missing')).toBeUndefined();
  });

  it('previews each industry and exposes its real landing-page URL', () => {
    const { container } = render(<RouterProvider><IndustryNavigator /></RouterProvider>);
    const panel = container.querySelector('.industry-index-preview');
    const layers = Array.from(container.querySelectorAll('.industry-preview-layer'));
    expect(layers).toHaveLength(5);
    for (const item of INDUSTRIES) {
      const link = screen.getByRole('link', { name: item.name });
      expect(link.getAttribute('href')).toBe(industryPath(item.id));
      fireEvent.focus(link);
      expect(screen.getByRole('heading', { name: item.headline })).toBeTruthy();
      expect(container.querySelector('.industry-index-preview')).toBe(panel);
      expect(Array.from(container.querySelectorAll('.industry-preview-layer'))).toEqual(layers);
      expect(container.querySelectorAll('.industry-preview-layer[aria-hidden="false"]')).toHaveLength(1);
    }
  });

  it('matches a fictional transaction', () => {
    render(<IndustryConcept id="fintech" />);
    fireEvent.click(screen.getByRole('button', { name: /Mark selected payment matched/ }));
    expect((screen.getByRole('button', { name: 'Payment matched' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /Reset demo/ }));
    expect(screen.getByRole('button', { name: /Mark selected payment matched/ })).toBeTruthy();
  });

  it('runs only a predefined support example', () => {
    render(<IndustryConcept id="ai-saas" />);
    fireEvent.click(screen.getByRole('button', { name: 'Invoice request' }));
    fireEvent.click(screen.getByRole('button', { name: 'Run example workflow' }));
    expect(screen.getByText('Billing support')).toBeTruthy();
  });

  it('issues and returns fictional equipment', () => {
    render(<IndustryConcept id="enterprise" />);
    fireEvent.change(screen.getByRole('combobox', { name: 'Assign to' }), { target: { value: 'Demo employee B' } });
    fireEvent.click(screen.getByRole('button', { name: /Issue selected equipment/ }));
    expect(screen.getByText('Demo employee B')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Return selected equipment/ }));
    expect(screen.getByRole('button', { name: /Issue selected equipment/ })).toBeTruthy();
  });

  it('packs and ships a fictional order', () => {
    render(<IndustryConcept id="ecommerce" />);
    fireEvent.click(screen.getByRole('button', { name: /Mark demo order packed/ }));
    fireEvent.click(screen.getByRole('button', { name: /Mark demo order shipped/ }));
    expect((screen.getByRole('button', { name: 'Order shipped' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
