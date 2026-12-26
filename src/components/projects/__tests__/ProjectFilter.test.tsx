import { SearchParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import React from 'react';

import ProjectFilter from '@/components/projects/ProjectFilter';
import { act, fireEvent, render, screen } from '@/utils/test-utils';

import { glideCards } from '../cardsGlide';

jest.mock('../cardsGlide', () => ({ glideCards: jest.fn((_, change: () => void) => change()) }));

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

  describe('on an iPhone', () => {
    const { matchMedia, CSS: css } = window;
    const startViewTransition = jest.fn((change: () => void) => {
      change();
      return { finished: Promise.resolve() };
    });
    const onIphone = (width: number) =>
      Object.assign(window, {
        CSS: { supports: (property: string) => property === '-webkit-touch-callout' },
        matchMedia: (query: string) => ({ matches: width < Number(/width < (\d+)px/.exec(query)?.[1]) }),
      });
    beforeEach(() => {
      jest.clearAllMocks();
      Object.assign(document, { startViewTransition });
    });
    afterEach(() => {
      Object.assign(window, { matchMedia, CSS: css });
      Reflect.deleteProperty(document, 'startViewTransition');
    });
    const choose = () => fireEvent.click(screen.getByRole('button', { name: /Apstādījumi/ }));

    test('the browser shows no pictures of the cards: until they can move themselves, they simply change', async () => {
      onIphone(430);
      renderFilter();
      choose();
      expect(glideCards).not.toHaveBeenCalled();
      expect(screen.getByText('A')).not.toBeVisible();

      // The press fetched what moves them.
      await act(async () => undefined);
      fireEvent.click(screen.getByRole('button', { name: /Visi/ }));
      expect(glideCards).toHaveBeenCalledTimes(1);
      expect(screen.getByText('A')).toBeVisible();
      expect(startViewTransition).not.toHaveBeenCalled();
    });

    test('in a wide window, where cards have other shapes and no bar is at the bottom, the browser does it', () => {
      onIphone(1024);
      renderFilter();
      choose();
      expect(startViewTransition).toHaveBeenCalledTimes(1);
      expect(glideCards).not.toHaveBeenCalled();
    });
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
