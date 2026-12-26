'use client';

import { useTranslations } from 'next-intl';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import styled, { css } from 'styled-components';

import {
  FilterCount,
  FilterOption,
  Inline,
  layout,
  lineRow,
  media,
  space,
  Stack,
  TravellingLine,
  visuallyHidden,
  wantsStill,
} from '@/design-system';
import type { CategoryOption } from '@/lib/projects';
import useAddressParam, { setAddressParam } from '@/utils/hooks/useAddressParam';
import { iosPart } from '@/utils/iosPart';
import { isIos } from '@/utils/isIos';

import { travel } from './filterMovement';

const PARAM = 'kategorija';

/**
 * On iPhones the browser shows its pictures of a page change only down to the address bar, and the
 * strip behind the bar turns solid meanwhile. So there the cards move themselves, or simply change
 * until that code is there.
 */
const cards = iosPart(() => import('./cardsGlide'));
const glidesByItself = () => isIos() && window.matchMedia(media.query.down('md')).matches;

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
  const { isHydrating, value: requested } = useAddressParam(PARAM);
  const fromAddress = categories.some(({ slug }) => slug === requested) ? requested : null;
  const [active, setActive] = useState(fromAddress);
  const [address, setAddress] = useState(fromAddress);
  const scopeRef = useRef<HTMLDivElement>(null);
  const shelfRef = useRef<HTMLDivElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const chosenRef = useRef<HTMLElement>(null);
  const glideRef = useRef<ViewTransition>(null);

  // The address changed (a link to a category, Back, "Projects" in the menu): follow it.
  if (address !== fromAddress) {
    setAddress(fromAddress);
    setActive(fromAddress);
  }

  // Before the browser paints: the fill and, on phones, the row are on their way in the first frame.
  // A page that opens with a category simply has it chosen.
  useLayoutEffect(() => {
    if (isHydrating) return;
    const [shelf, options, fill] = [shelfRef.current, optionsRef.current, fillRef.current];
    const chosen = options?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!shelf || !options || !fill || !chosen) return;
    const last = chosenRef.current;
    chosenRef.current = chosen;
    if (last !== chosen && (last || active !== null)) travel({ shelf, options, fill }, chosen, last);
  }, [active, isHydrating]);

  if (categories.length < 2) return children;

  const select = (slug: string | null) => {
    if (slug === active) return;

    setAddressParam(PARAM, slug);

    const scope = scopeRef.current;
    const shelf = shelfRef.current;
    const canGlide =
      scope &&
      shelf &&
      'startViewTransition' in document &&
      !wantsStill();

    if (!canGlide) {
      setActive(slug);
      return;
    }
    if (glidesByItself()) {
      cards.load();
      const change = () => flushSync(() => setActive(slug));
      const own = cards.get();
      if (own) own.glideCards(scope, change);
      else change();
      return;
    }

    // Each card and the row of options get their own transition name only while the filter changes.
    const parts = [scope, shelf];
    parts.forEach((part) => (part.dataset.gliding = ''));
    const glide = document.startViewTransition(() => flushSync(() => setActive(slug)));
    glideRef.current = glide;
    const settle = () => {
      // Another one was picked meanwhile and needs the names now.
      if (glideRef.current === glide) parts.forEach((part) => delete part.dataset.gliding);
    };
    glide.finished.then(settle, settle);
  };

  const shown = categories.find((category) => category.slug === active)?.count ?? total;

  return (
    <Stack gap='next'>
      <Shelf ref={shelfRef}>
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
          <TravellingLine ref={fillRef} isFilled />
        </Options>
      </Shelf>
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

/** On phones the options are one row that can be swiped and runs to the screen edges. */
const Shelf = styled.div`
  position: relative;

  /* Live while the cards glide, like the header (GlobalStyles). */
  &[data-gliding] {
    view-transition-name: filter;
  }

  ${media.down('md')`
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

/** Wraps on wide screens, into rows of even length instead of leaving one behind. */
const Options = styled(Inline)`
  gap: ${space[2]};
  ${lineRow}

  ${media.up('md')`
    display: block;
    margin: 0 calc(-1 * ${space[2]}) calc(-1 * ${space[2]}) 0;
    text-wrap: balance;

    > button {
      margin: 0 ${space[2]} ${space[2]} 0;
      vertical-align: top;
    }
  `}

  ${media.down('md')`
    flex-wrap: nowrap;
    width: max-content;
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
