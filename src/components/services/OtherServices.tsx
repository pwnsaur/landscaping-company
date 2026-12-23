import styled from 'styled-components';

import Photo from '@/components/page/Photo';
import {
  color,
  drawnLine,
  drawnLineShown,
  media,
  MediaFrame,
  onward,
  onwardShown,
  space,
  Text,
  throughWindow,
} from '@/design-system';
import { Link } from '@/i18n/navigation';

export type OtherService = { slug: string; title: string; imageSrc?: string };

/** The other services at the end of a service page: a small photo and a name each. Rows on phones, side by side on larger screens. */
const OtherServices = ({ services }: { services: OtherService[] }) => (
  <List>
    {services.map(({ slug, title, imageSrc }) => (
      <li key={slug}>
        <Way href={`/services/${slug}`}>
          <Frame ratio='4 / 3'>
            {imageSrc && <Picture src={imageSrc} alt='' preset='small' />}
          </Frame>
          <Name variant='subheading' as='h3' tone='link'>
            <Label>{title}</Label>
          </Name>
          <Handle />
        </Way>
      </li>
    ))}
  </List>
);

export default OtherServices;

const List = styled.ul`
  display: grid;
  gap: ${space[6]};

  ${media.up('sm')`
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: ${space[10]} ${space[6]};
  `}

  ${media.up('lg')`
    grid-template-columns: repeat(4, minmax(0, 1fr));
  `}
`;

const Frame = styled(MediaFrame)`
  ${media.up('sm')`
    grid-column: 1 / -1;
  `}
`;

const Picture = styled(Photo)`
  ${throughWindow}
`;

const Label = styled.span`
  color: ${color.text.link};
  ${drawnLine}
`;

/** A long Russian word may be wider than its column, except in the two wide ones on tablets. */
const Name = styled(Text)`
  hyphens: auto;
  overflow-wrap: anywhere;

  ${media.up('sm')`
    padding-top: ${space[1]};
    hyphens: manual;
  `}

  ${media.up('lg')`
    hyphens: auto;
  `}
`;

const Handle = styled.span`
  line-height: 0;

  &::after {
    ${onward}
  }
`;

const Way = styled(Link)`
  display: grid;
  grid-template-columns: min(26vw, 7rem) minmax(0, 1fr) auto;
  align-items: center;
  gap: ${space[3]};

  ${media.up('sm')`
    gap: ${space[4]};
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: start;
  `}

  &:active ${Handle}::after {
    ${onwardShown}
  }

  ${media.canHover`
    &:hover ${Label} {
      ${drawnLineShown}
    }

    &:hover ${Handle}::after {
      ${onwardShown}
    }
  `}
`;
