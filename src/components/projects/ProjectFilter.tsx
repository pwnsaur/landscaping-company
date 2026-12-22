'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, type ReactNode } from 'react';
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

type ProjectFilterProps = {
  categories: CategoryOption[];
  total: number;
  /** Server-rendered cards; each grid item carries `data-category={slug}`. */
  children: ReactNode;
};

/**
 * Category filter above the projects. Cards stay server-rendered; the filter only hides
 * non-matching ones with CSS, and mirrors the choice in `?kategorija=` so a filtered view
 * can be shared. Where the browser can, the remaining photos glide to their new places.
 */
const ProjectFilter = ({ categories, total, children }: ProjectFilterProps) => {
  const t = useTranslations('projects');
  const [active, setActive] = useState<string | null>(null);
  const scopeRef = useRef<HTMLDivElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);

  // Read a shared filter from the URL once on load (the page itself is static).
  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get(PARAM);
    if (initial && categories.some((category) => category.slug === initial)) {
      setActive(initial);
    }
  }, [categories]);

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
      <Status role='status'>{t('shown', { count: shown })}</Status>
      <Scope ref={scopeRef} $active={active} data-filtered={active ?? undefined}>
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

const Scope = styled.div<{ $active: string | null }>`
  &[data-gliding] [data-category] {
    view-transition-name: match-element;
    view-transition-class: glide;
  }

  ${({ $active }) =>
    $active &&
    css`
      [data-category]:not([data-category='${$active}']) {
        display: none;
      }
    `}
`;
