'use client';

// eslint-disable-next-line no-restricted-imports -- The one link that leaves the visitor's language.
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useLayoutEffect, useRef, useState } from 'react';
import styled from 'styled-components';

import {
  color,
  drawnLine,
  hover,
  lineRow,
  lineStop,
  loadAllLetters,
  radius,
  space,
  text,
  tokens,
  TravellingLine,
  wantsStill,
} from '@/design-system';
import { usePathname } from '@/i18n/navigation';
import { type Locale, LOCALE_TAGS, localizedPath, rememberLocale, routing } from '@/i18n/routing';
import { isOrdinaryPress } from '@/utils/linkPress';
import { moveFocus } from '@/utils/moveFocus';
import { currentPlace, type Place, topOf } from '@/utils/pageChange/pagePlace';
import { holdStill, keepPage } from '@/utils/pageChange/pageReturn';

/** Found again by what stood there, also when the page happens to be as long in the other language. */
const placeInWords = (): Place => ({ ...currentPlace(), height: undefined });

/**
 * The letters of the other language may still be on their way. Once they are there, lines break in
 * other places, so the visitor is put back once more, unless they have gone on by themselves.
 */
const goBackTo = (place: Place) => {
  window.scrollTo(0, topOf(place));
  const { scrollY } = window;
  void document.fonts?.ready.then(() => {
    if (Math.abs(window.scrollY - scrollY) < 2) window.scrollTo(0, topOf(place));
  });
};

/** The press that changed the language. The whole page is replaced, this component included. */
let press: { place: Place; from: Locale; at: number } | undefined;

/**
 * "LV · EN · RU" in the header. Each link points to the same page in another language
 * and stores the choice, so an address without a language opens in that one next time. Only a
 * press counts as a choice: following somebody's link to an English page is none.
 * What the visitor was looking at stays where it is, however long the words are in the other
 * language, and so does the project filter (`?kategorija=`).
 */
const LanguageSwitcher = () => {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations('nav');
  const switcherRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  /** Pressed, and on its way: the line sets off at once, however long the page takes. */
  const [chosen, setChosen] = useState(locale);

  // The query is only known in the browser (pages are static), so it joins the links when
  // the pointer or focus reaches them, before any click. The pages behind them and their
  // letters are fetched then too.
  const [query, setQuery] = useState<string>();
  const prepare = () => {
    setQuery(window.location.search);
    loadAllLetters();
  };

  // `scroll={false}` keeps the position, except that Next jumps to the top when the address has
  // a query. That happens in a layout effect further up, so after this one. A microtask runs once
  // they are all done and before the page transition takes its picture of the new page.
  useLayoutEffect(() => {
    if (!press) return;
    const { place, from, at } = press;
    press = undefined;
    holdStill();
    const linkOf = (option: Locale) => switcherRef.current?.querySelector<HTMLElement>(`[hreflang=${option}]`);
    // The link that was pressed is gone with the old page. Its twin takes the focus, so somebody
    // on a keyboard or a screen reader is still where they were.
    moveFocus(linkOf(locale));
    goOn(lineRef.current, linkOf(from), linkOf(locale), performance.now() - at);
    queueMicrotask(() => goBackTo(place));
  }, [locale]);

  return (
    <Switcher
      ref={switcherRef}
      role='group'
      aria-label={t('language')}
      onPointerEnter={prepare}
      onFocus={prepare}
    >
      {routing.locales.map((option) => (
        <LocaleLink
          key={option}
          href={`${localizedPath(option, pathname)}${query ?? ''}`}
          prefetch={query === undefined || option === locale ? false : null}
          scroll={false}
          hrefLang={option}
          lang={option}
          title={LOCALE_TAGS[option].label}
          // Starts with what can be seen, for those who press things by saying what they see.
          aria-label={`${option.toUpperCase()}, ${LOCALE_TAGS[option].label}`}
          aria-current={option === locale ? 'true' : undefined}
          $isChosen={option === chosen}
          // Before the click, which a link opened in a new tab never gets.
          onPointerDown={() => rememberLocale(option)}
          onClick={(click) => {
            rememberLocale(option);
            // In a tab of its own: this page stays in its language.
            if (option === locale || !isOrdinaryPress(click)) return;
            press = { place: placeInWords(), from: locale, at: performance.now() };
            setChosen(option);
            keepPage();
          }}
        >
          {option.toUpperCase()}
        </LocaleLink>
      ))}
      <TravellingLine ref={lineRef} />
    </Switcher>
  );
};

export default LanguageSwitcher;

/** The line was on its way when the page was replaced: the new one goes on from there. */
const goOn = (line: HTMLElement | null, from?: HTMLElement | null, to?: HTMLElement | null, after = 0) => {
  if (!line?.animate || !from || !to || wantsStill()) return;
  const way = from.getBoundingClientRect().left - to.getBoundingClientRect().left;
  const { duration, easing } = tokens.motion;
  line.animate(
    { translate: [`${way}px 0`, '0 0'] },
    { duration: Number.parseFloat(duration.slower), easing: easing.emphasized }
  ).currentTime = after;
};

const Switcher = styled.div`
  ${lineRow}
  --line-x: ${space[2]};
  --line-y: ${space[2]};
  display: flex;
  align-items: center;
  gap: ${space[1]};
  /* Optical: the last code ends at the page edge, not its larger touch area. */
  margin-right: calc(-1 * ${space[2]});
`;

const LocaleLink = styled(Link)<{ $isChosen: boolean }>`
  ${text.label}
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 2.5rem;
  min-height: 2.5rem;
  padding: ${space[2]};
  border-radius: ${radius.pill};
  letter-spacing: 0.06em;
  color: ${({ $isChosen }) => ($isChosen ? color.text.strong : color.text.muted)};
  ${drawnLine}
  ${({ $isChosen }) => $isChosen && lineStop}

  ${hover`
    color: ${color.text.link};
  `}
`;
