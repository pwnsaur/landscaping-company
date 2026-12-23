import { useTranslations } from 'next-intl';
import styled from 'styled-components';

import { color, layout, media, space, Stack, Text, z } from '@/design-system';

import SeasonTree from './SeasonTree';

const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;

/**
 * What we stand by, told through a year: one tree stays in view and changes with the season whose
 * words are being read. Every season has the same three things: a principle, what it means for the
 * visitor, and what we do in the garden meanwhile.
 */
const Seasons = () => {
  const t = useTranslations('seasons');

  return (
    <section>
      <Text variant='title'>
        {t('title')}
      </Text>
      <Year data-year>
        <Window>
          <SeasonTree />
        </Window>
        <ol>
          {SEASONS.map((season) => (
            <Passage key={season} data-season>
              <Stack gap={4}>
                <Text variant='eyebrow'>{t(`${season}.name`)}</Text>
                <Principle variant='title' as='h3'>
                  {t(`${season}.principle`)}
                </Principle>
                <Text variant='lead' measure>
                  {t(`${season}.meaning`)}
                </Text>
                <Text tone='muted' measure>
                  {t(`${season}.work`)}
                </Text>
              </Stack>
            </Passage>
          ))}
        </ol>
      </Year>
    </section>
  );
};

export default Seasons;

const Year = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  column-gap: ${layout.section};
  margin-top: ${space[12]};

  ${media.down('lg')`
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: ${space[8]};
  `}

  ${media.down('md')`
    grid-template-columns: minmax(0, 1fr);
    margin-top: 0;
  `}
`;

const Window = styled.div`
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
    width: auto;
    /* A little wider than the words, whose letters may reach past their edge. */
    margin-inline: calc(-1 * ${space[2]});
    padding-top: calc(${layout.navHeight} + ${space[2]});
    background: ${color.bg.canvas};

    canvas {
      width: min(72%, 36svh);
    }

    &::after {
      content: '';
      position: absolute;
      top: 100%;
      left: 0;
      right: 0;
      height: ${space[10]};
      background: linear-gradient(${color.bg.canvas}, transparent);
    }
  `}
`;

/** Beside the tree a long Russian word may be wider than the column. */
const Principle = styled(Text)`
  hyphens: auto;
  overflow-wrap: anywhere;
`;

const Passage = styled.li`
  display: grid;
  align-content: center;
  min-height: 72svh;

  ${media.down('md')`
    min-height: 50svh;
  `}
`;
