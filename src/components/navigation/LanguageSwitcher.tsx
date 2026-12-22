'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import styled from 'styled-components';

import { color, hover, radius, space, text, transition } from '@/design-system';
import { Link, usePathname } from '@/i18n/navigation';
import { LOCALE_TAGS, routing } from '@/i18n/routing';

/**
 * "LV · EN · RU" in the header. Each link points to the same page in another language
 * and stores the choice (NEXT_LOCALE cookie), so `/` opens in that language next time.
 * The page keeps its scroll position and project filter (`?kategorija=`). Known limit: the
 * first switch with a filter active lands at the top of the (then short) list.
 */
const LanguageSwitcher = () => {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations('nav');

  // The query is only known in the browser (pages are static), so it joins the links when
  // the pointer or focus reaches them, before any click.
  const [query, setQuery] = useState('');
  const readQuery = () => setQuery(window.location.search);

  return (
    <Switcher
      role='group'
      aria-label={t('language')}
      onPointerEnter={readQuery}
      onFocus={readQuery}
    >
      {routing.locales.map((option) => (
        <LocaleLink
          key={option}
          href={`${pathname}${query}`}
          locale={option}
          scroll={false}
          hrefLang={option}
          lang={option}
          title={LOCALE_TAGS[option].label}
          aria-label={LOCALE_TAGS[option].label}
          aria-current={option === locale ? 'true' : undefined}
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
