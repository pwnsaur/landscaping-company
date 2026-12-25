import type { CSSProperties } from 'react';
import styled from 'styled-components';

import Photo from '@/components/page/Photo';
import Unfolding from '@/components/page/Unfolding';
import {
  color,
  distance,
  fitWords,
  media,
  MediaFrame,
  onward,
  onwardShown,
  Text,
  throughWindow,
  titleLine,
  titleLineShown,
  vars,
} from '@/design-system';
import { Link } from '@/i18n/navigation';
import { widestWord } from '@/lib/wordWidth';

export type OtherService = { slug: string; title: string; imageSrc?: string };

/** The other services at the end of a service page: a small photo and a name each. Rows on phones, side by side on larger screens. */
const OtherServices = ({ services }: { services: OtherService[] }) => (
  <Unfolding points='h3'>
    <List style={{ '--widest-word': widestWord(services.map(({ title }) => title)) } as CSSProperties}>
      {services.map(({ slug, title, imageSrc }) => (
        <Item key={slug}>
          <Way href={`/services/${slug}`}>
            <Frame ratio='4 / 3'>
              {imageSrc && <Picture src={imageSrc} alt='' preset='small' isSoft />}
            </Frame>
            <Name variant='subheading' as='h3' tone='link'>
              <Label>{title}</Label>
            </Name>
            <Handle />
          </Way>
        </Item>
      ))}
    </List>
  </Unfolding>
);

export default OtherServices;

/** The photo in a row on phones. It gives way when a long word needs the room. */
const PHOTO = 'min(26vw, 7rem)';
const HANDLE = '2.5rem';

const List = styled.ul`
  display: grid;
  gap: ${distance.next};

  ${media.up('sm')`
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: ${distance.apart} ${distance.next};
  `}

  ${media.up('lg')`
    grid-template-columns: repeat(4, minmax(0, 1fr));
  `}
`;

const Item = styled.li`
  container-type: inline-size;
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
  ${titleLine}
`;

/** What is left beside the photo and the handle, and further up beside the handle alone. */
const Name = styled(Text)`
  ${fitWords('subheading', `100cqi - ${PHOTO} - ${HANDLE} - 2 * ${distance.close}`)}

  ${media.up('sm')`
    ${fitWords('subheading', `100cqi - ${HANDLE} - ${distance.close}`)}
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
  grid-template-columns:
    minmax(3.5rem, ${PHOTO})
    minmax(min(var(--widest-word) * ${vars.text.body.size}, 53%), 1fr)
    auto;
  align-items: center;
  gap: ${distance.close};

  ${media.up('sm')`
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: start;
  `}

  &:active ${Handle}::after {
    ${onwardShown}
  }

  ${media.canHover`
    &:hover ${Label} {
      ${titleLineShown}
    }

    &:hover ${Handle}::after {
      ${onwardShown}
    }
  `}
`;
