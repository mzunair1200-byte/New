import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { IndustryHealthcare } from '../components/IndustryHealthcare';
import { RouterProvider } from '../lib/router';

afterEach(cleanup);

describe('fictional healthcare workflow concept', () => {
  it('progresses through intake, appointment, handoff and resets', () => {
    render(<RouterProvider><IndustryHealthcare /></RouterProvider>);
    expect(screen.getByText('Interactive concept · demo data')).toBeTruthy();
    expect(screen.getByText('0 of 3 steps complete')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Review intake/ }));
    expect(screen.getByText('1 of 3 steps complete')).toBeTruthy();
    const confirm = screen.getByRole('button', { name: /Confirm demo appointment/ }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /10:15/ }));
    expect(confirm.disabled).toBe(false);
    fireEvent.click(confirm);
    expect(screen.getByText('2 of 3 steps complete')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Mark handoff ready/ }));
    expect(screen.getByText('3 of 3 steps complete')).toBeTruthy();
    expect((screen.getByRole('button', { name: /Demo workflow complete/ }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: /Reset demo/ }));
    expect(screen.getByText('0 of 3 steps complete')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Review intake/ })).toBeTruthy();
  });

  it('allows exploration without permitting an incomplete handoff', () => {
    render(<RouterProvider><IndustryHealthcare /></RouterProvider>);
    fireEvent.click(screen.getByRole('button', { name: /Care coordination/ }));
    expect((screen.getByRole('button', { name: /Mark handoff ready/ }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('Review intake and confirm an appointment first.')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Discuss a healthcare project/ }).getAttribute('href')).toBe('/contact?service=tech');
  });
});
