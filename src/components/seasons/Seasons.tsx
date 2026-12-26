import { useTranslations } from 'next-intl';
import styled from 'styled-components';

import Unfolding from '@/components/page/Unfolding';
import {
  aroundHeld,
  color,
  distance,
  HELD_OVERHANG,
  heldInPlace,
  layout,
  leaf,
  media,
  space,
  Stack,
  Text,
  unfoldOnce,
  z,
} from '@/design-system';

import SeasonTree from './SeasonTree';

const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;

const JOBS = ['first', 'second', 'third'] as const;

/** A year in the garden: one tree stays in view and turns with the season whose jobs are being read. */
const Seasons = () => {
  const t = useTranslations('seasons');

  return (
    <section>
      <Stack gap='close'>
        <Text variant='title'>{t('title')}</Text>
        <Text tone='muted'>{t('text')}</Text>
      </Stack>
      <Year data-year>
        <Place>
          <SeasonTree />
        </Place>
        <Passages>
          {SEASONS.map((season) => (
            <Passage key={season} data-season>
              <Stack gap='next'>
                <Text variant='heading' as='h3'>
                  {t(`${season}.name`)}
                </Text>
                <Jobs>
                  {JOBS.map((job) => (
                    <Stack key={job} as='li' gap='same'>
                      <Text tone='strong'>{t(`${season}.${job}`)}</Text>
                      <Text tone='muted'>{t(`${season}.${job}Text`)}</Text>
                    </Stack>
                  ))}
                </Jobs>
              </Stack>
            </Passage>
          ))}
        </Passages>
      </Year>
    </section>
  );
};

export default Seasons;

const Year = styled(Unfolding)`
  ${aroundHeld}
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  column-gap: ${layout.section};
  margin-top: ${distance.apart};

  ${media.down('lg')`
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: ${distance.next};
  `}

  ${media.down('md')`
    grid-template-columns: minmax(0, 1fr);
    margin-top: 0;
  `}
`;

const Place = styled.div`
  --size: min(100%, 68svh);
  position: sticky;
  top: calc((100svh + ${layout.navHeight} - 68svh) / 2);
  align-self: start;
  width: var(--size);

  ${media.down('md')`
    /* The words pass under it: it covers everything up to the top of the screen. */
    top: 0;
    z-index: ${z.raised};
    display: grid;
    justify-items: center;
    ${heldInPlace}
    padding-top: calc(${layout.navHeight} + ${space[2]});

    &::before,
    &::after {
      content: '';
      position: absolute;
      /* A little wider than the words, whose letters may reach past their edge. */
      inset-inline: calc(${HELD_OVERHANG} - ${space[2]});
    }

    &::before {
      inset-block: 0;
      z-index: ${z.behind};
      background: ${color.bg.canvas};
    }

    &::after {
      top: 100%;
      height: ${space[10]};
      background: linear-gradient(${color.bg.canvas}, transparent);
    }
  `}
`;

/** Over the drawing, whose haze reaches behind the words. */
const Passages = styled.ol`
  position: relative;
`;

const Jobs = styled.ul`
  display: grid;
  gap: ${distance.next};

  li {
    position: relative;
    padding-left: ${space[8]};

    &::before {
      ${leaf}
      ${unfoldOnce()}
      position: absolute;
      top: 0.4em;
      left: 0;
    }
  }
`;

const Passage = styled.li`
  display: grid;
  align-content: center;
  min-height: 72svh;
  padding-block: ${distance.apart};

  ${media.down('md')`
    min-height: 50svh;
  `}
`;
