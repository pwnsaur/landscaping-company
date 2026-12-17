'use client';

import { useEffect, useState, type ReactNode } from 'react';
import styled, { css } from 'styled-components';

import { Chip, ChipCount, Inline, layout, media, space, Stack, visuallyHidden } from '@/design-system';
import type { CategoryOption } from '@/lib/projects';

const PARAM = 'kategorija';

type ProjectFilterProps = {
  categories: CategoryOption[];
  total: number;
  /** Server-rendered cards; each grid item carries `data-category={slug}`. */
  children: ReactNode;
};

/** Latvian count agreement: 1, 21, 31… take the singular (but 11 doesn't). */
const projectCount = (count: number) => {
  const singular = count % 10 === 1 && count % 100 !== 11;
  return `Rādīt${singular ? 's' : 'i'} ${count} projekt${singular ? 's' : 'i'}`;
};

/**
 * Category chips above the project grid. Cards stay server-rendered; the filter only
 * hides non-matching ones with CSS, and mirrors the choice in `?kategorija=` so a
 * filtered view can be shared.
 */
const ProjectFilter = ({ categories, total, children }: ProjectFilterProps) => {
  const [active, setActive] = useState<string | null>(null);

  // Read a shared filter from the URL once on load (the page itself is static).
  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get(PARAM);
    if (initial && categories.some((category) => category.slug === initial)) {
      setActive(initial);
    }
  }, [categories]);

  if (categories.length < 2) return <>{children}</>;

  const select = (slug: string | null) => {
    setActive(slug);
    const url = new URL(window.location.href);
    if (slug) url.searchParams.set(PARAM, slug);
    else url.searchParams.delete(PARAM);
    window.history.replaceState(window.history.state, '', url);
  };

  const shown = categories.find((category) => category.slug === active)?.count ?? total;

  return (
    <Stack gap={8}>
      <ChipRow role='group' aria-label='Projektu kategorijas' gap={2}>
        <Chip aria-pressed={active === null} onClick={() => select(null)}>
          Visi <ChipCount>{total}</ChipCount>
        </Chip>
        {categories.map((category) => (
          <Chip
            key={category.slug}
            aria-pressed={active === category.slug}
            onClick={() => select(category.slug)}
          >
            {category.label} <ChipCount>{category.count}</ChipCount>
          </Chip>
        ))}
      </ChipRow>
      <Status role='status'>{projectCount(shown)}</Status>
      <Scope $active={active}>{children}</Scope>
    </Stack>
  );
};

export default ProjectFilter;

/** Wraps on wide screens; on phones it becomes one swipeable row that runs to the screen edges. */
const ChipRow = styled(Inline)`
  ${media.down('md')`
    flex-wrap: nowrap;
    overflow-x: auto;
    margin-inline: calc(-1 * ${layout.gutter});
    padding: ${space[1]} ${layout.gutter};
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
  ${({ $active }) =>
    $active &&
    css`
      [data-category]:not([data-category='${$active}']) {
        display: none;
      }
    `}
`;
