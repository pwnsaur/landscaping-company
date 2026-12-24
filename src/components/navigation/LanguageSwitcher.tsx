'use client';

// eslint-disable-next-line no-restricted-imports -- The one link that leaves the visitor's language.
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import styled from 'styled-components';

import { color, hover, loadAllLetters, radius, space, text, transition } from '@/design-system';
import { usePathname } from '@/i18n/navigation';
import { LOCALE_TAGS, localizedPath, rememberLocale, routing } from '@/i18n/routing';
import { currentPlace, type Place, topOf } from '@/utils/pagePlace';
import { holdStill, keepPage } from '@/utils/pageReturn';

/** Where the visitor was when they changed the language. The whole page is replaced, this component included. */
let keptPlace: Place | undefined;

/**
 * "LV · EN · RU" in the header. Each link points to the same page in another language
 * and stores the choice, so an address without a language opens in that one next time.
 * What the visitor was looking at stays where it is, however long the words are in the other
 * language, and so does the project filter (`?kategorija=`).
 */
const LanguageSwitcher = () => {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations('nav');
  const switcherRef = useRef<HTMLDivElement>(null);

  // The query is only known in the browser (pages are static), so it joins the links when
  // the pointer or focus reaches them, before any click. The pages behind them and their
  // letters are fetched then too.
  const [query, setQuery] = useState<string>();
  const prepare = () => {
    setQuery(window.location.search);
    loadAllLetters();
  };

  // Someone who followed a link with a language in it keeps that language as well.
  useEffect(() => {
    if (window.location.pathname.split('/')[1] === locale) rememberLocale(locale);
  }, [locale]);

  // `scroll={false}` keeps the position, except that Next jumps to the top when the address has
  // a query. That happens in a layout effect further up, so after this one. A microtask runs once
  // they are all done and before the page transition takes its picture of the new page.
  useLayoutEffect(() => {
    if (!keptPlace) return;
    const place = keptPlace;
    keptPlace = undefined;
    holdStill();
    // The link that was pressed is gone with the old page. Its twin takes the focus, so somebody
    // on a keyboard or a screen reader is still where they were.
    switcherRef.current?.querySelector<HTMLElement>('[aria-current]')?.focus({ preventScroll: true });
    queueMicrotask(() => window.scrollTo(0, topOf(place)));
  }, []);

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
          // Before the click, which a link opened in a new tab never gets.
          onPointerDown={() => rememberLocale(option)}
          onClick={() => {
            rememberLocale(option);
            if (option === locale) return;
            keptPlace = currentPlace();
            keepPage();
          }}
        >
          {option.toUpperCase()}
        </LocaleLink>
      ))}
    </Switcher>
  );
};

export default LanguageSwitcher;

const Switcher = styled.div`
  display: flex;
  align-items: center;
  gap: ${space[1]};
  /* Optical: the last code ends at the page edge, not its larger touch area. */
  margin-right: calc(-1 * ${space[2]});
`;

const LocaleLink = styled(Link)`
  ${text.label}
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 2.5rem;
  min-height: 2.5rem;
  border-radius: ${radius.pill};
  letter-spacing: 0.06em;
  color: ${color.text.muted};
  text-decoration: underline;
  text-decoration-color: transparent;
  text-underline-offset: 0.45em;
  ${transition(['color', 'text-decoration-color'])}

  ${hover`
    color: ${color.text.link};
  `}

  &[aria-current='true'] {
    color: ${color.text.strong};
    text-decoration-color: ${color.accent.default};
  }
`;
