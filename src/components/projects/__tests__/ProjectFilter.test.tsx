import { SearchParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import React from 'react';

import ProjectFilter from '@/components/projects/ProjectFilter';
import { fireEvent, render, screen } from '@/utils/test-utils';

const categories = [
  { label: 'Privātie dārzi', slug: 'privatie-darzi', count: 1 },
  { label: 'Apstādījumi', slug: 'apstadijumi', count: 2 },
];

const shownLabels = { 1: 'Rādīts 1 projekts', 2: 'Rādīti 2 projekti', 3: 'Rādīti 3 projekti' };

const renderFilter = () =>
  render(
    <SearchParamsContext value={new URLSearchParams(window.location.search)}>
      <ProjectFilter categories={categories} total={3} shownLabels={shownLabels}>
        <div data-category='privatie-darzi'>A</div>
        <div data-category='apstadijumi'>B</div>
        <div data-category='apstadijumi'>C</div>
      </ProjectFilter>
    </SearchParamsContext>
  );

describe('ProjectFilter', () => {
  afterEach(() => window.history.replaceState(null, '', '/'));

  test('selecting a chip marks it pressed, updates the URL and the status', () => {
    renderFilter();

    fireEvent.click(screen.getByRole('button', { name: /Apstādījumi/ }));

    expect(screen.getByRole('button', { name: /Apstādījumi/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /Visi/ })).toHaveAttribute('aria-pressed', 'false');
    expect(window.location.search).toBe('?kategorija=apstadijumi');
    expect(screen.getByRole('status')).toHaveTextContent('Rādīti 2 projekti');

    fireEvent.click(screen.getByRole('button', { name: /Privātie dārzi/ }));
    expect(screen.getByRole('status')).toHaveTextContent('Rādīts 1 projekts');
  });

  test('has the filter from the address in its very first render', () => {
    window.history.replaceState(null, '', '/projects?kategorija=privatie-darzi');
    renderFilter();
    expect(screen.getByRole('button', { name: /Privātie dārzi/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('A')).toBeVisible();
    expect(screen.getByText('B')).not.toBeVisible();
  });

  test('shows no chips with fewer than two categories', () => {
    render(
      <ProjectFilter categories={categories.slice(0, 1)} total={1} shownLabels={shownLabels}>
        <div>A</div>
      </ProjectFilter>
    );
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
  });
});
