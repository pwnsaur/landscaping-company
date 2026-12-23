'use client';

import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import styled, { css } from 'styled-components';

import {
  FilterCount,
  FilterOption,
  Inline,
  layout,
  media,
  space,
  Stack,
  visuallyHidden,
} from '@/design-system';
import type { CategoryOption } from '@/lib/projects';

const PARAM = 'kategorija';

const subscribeToNothing = () => () => {};
const isInBrowser = typeof window !== 'undefined';

/**
 * The category in the address. The page is static, so its HTML has none and the first render in
 * the browser must match that. When the visitor comes from another page (or goes back) there is
 * no such HTML, and the right cards show from the first frame.
 */
const useAddressCategory = () => {
  const isHydrating = useSyncExternalStore(subscribeToNothing, () => false, () => true);
  // On the server this hook would turn the static page into an empty one that waits for scripts.
  // eslint-disable-next-line react-hooks/rules-of-hooks -- never changes within one environment
  const params = isInBrowser ? useSearchParams() : null;
  return { isHydrating, category: isHydrating ? null : (params?.get(PARAM) ?? null) };
};

/** For the first moments of a shared link: sets the category before React runs, so no other cards flash by. */
const earlyFilter = (slugs: string[]) =>
  `(function(scope){var c=new URLSearchParams(location.search).get('${PARAM}');` +
  `if(${JSON.stringify(slugs)}.includes(c))scope.dataset.filtered=c})(document.currentScript.parentNode)`;

type ProjectFilterProps = {
  categories: CategoryOption[];
  total: number;
  /**
   * "15 projects shown" for each of the counts, in words. Written on the server: number and plural
   * rules are the most expensive thing a browser can be asked for while a page starts.
   */
  shownLabels: Record<number, string>;
  /** Server-rendered cards; each grid item carries `data-category={slug}`. */
  children: ReactNode;
};

/**
 * Category filter above the projects. Cards stay server-rendered; the filter only hides
 * non-matching ones with CSS, and mirrors the choice in `?kategorija=` so a filtered view
 * can be shared. Where the browser can, the remaining photos glide to their new places.
 */
const ProjectFilter = ({ categories, total, shownLabels, children }: ProjectFilterProps) => {
  const t = useTranslations('projects');
  const { isHydrating, category: requested } = useAddressCategory();
  const fromAddress = categories.some(({ slug }) => slug === requested) ? requested : null;
  const [active, setActive] = useState(fromAddress);
  const [address, setAddress] = useState(fromAddress);
  const scopeRef = useRef<HTMLDivElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);

  // The address changed (a link to a category, Back, "Projects" in the menu): follow it.
  if (address !== fromAddress) {
    setAddress(fromAddress);
    setActive(fromAddress);
  }

  // On phones the options are one swipeable row: keep the chosen one in sight, without moving the page.
  useEffect(() => {
    const row = optionsRef.current;
    const option = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!row || !option || row.scrollWidth <= row.clientWidth) return;
    const offset = option.getBoundingClientRect().left - row.getBoundingClientRect().left;
    row.scrollLeft += offset - (row.clientWidth - option.offsetWidth) / 2;
  }, [active]);

  if (categories.length < 2) return <>{children}</>;

  const select = (slug: string | null) => {
    if (slug === active) return;

    const url = new URL(window.location.href);
    if (slug) url.searchParams.set(PARAM, slug);
    else url.searchParams.delete(PARAM);
    window.history.replaceState(window.history.state, '', url);

    const scope = scopeRef.current;
    const canGlide =
      scope &&
      'startViewTransition' in document &&
      !window.matchMedia(media.query.reducedMotion).matches;

    if (!canGlide) {
      setActive(slug);
      return;
    }

    // Each card gets its own transition name only while the filter changes.
    scope.dataset.gliding = '';
    const { finished } = document.startViewTransition(() => flushSync(() => setActive(slug)));
    const settle = () => delete scope.dataset.gliding;
    finished.then(settle, settle);
  };

  const shown = categories.find((category) => category.slug === active)?.count ?? total;

  return (
    <Stack gap={8}>
      <Options ref={optionsRef} role='group' aria-label={t('filterLabel')}>
        <FilterOption aria-pressed={active === null} onClick={() => select(null)}>
          {t('filterAll')} <FilterCount>{total}</FilterCount>
        </FilterOption>
        {categories.map((category) => (
          <FilterOption
            key={category.slug}
            aria-pressed={active === category.slug}
            onClick={() => select(category.slug)}
          >
            {category.label} <FilterCount>{category.count}</FilterCount>
          </FilterOption>
        ))}
      </Options>
      <Status role='status'>{shownLabels[shown]}</Status>
      <Scope
        ref={scopeRef}
        $slugs={categories.map(({ slug }) => slug)}
        data-filtered={active ?? undefined}
        suppressHydrationWarning
      >
        {isHydrating && (
          <script dangerouslySetInnerHTML={{ __html: earlyFilter(categories.map(({ slug }) => slug)) }} />
        )}
        {children}
      </Scope>
    </Stack>
  );
};

export default ProjectFilter;

/** Wraps on wide screens; on phones it becomes one swipeable row that runs to the screen edges. */
const Options = styled(Inline)`
  gap: ${space[1]} ${space[7]};

  ${media.down('md')`
    flex-wrap: nowrap;
    overflow-x: auto;
    margin-inline: calc(-1 * ${layout.gutter});
    padding-inline: ${layout.gutter};
    scroll-padding-inline: ${layout.gutter};
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }
  `}
`;

const Status = styled.p`
  ${visuallyHidden}
`;

const Scope = styled.div<{ $slugs: string[] }>`
  &[data-gliding] [data-category] {
    view-transition-name: match-element;
    view-transition-class: glide;
  }

  ${({ $slugs }) =>
    $slugs.map(
      (slug) => css`
        &[data-filtered='${slug}'] [data-category]:not([data-category='${slug}']) {
          display: none;
        }
      `
    )}
`;
