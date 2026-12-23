'use client';

import { useState } from 'react';
import styled from 'styled-components';

import Photo from '@/components/page/Photo';
import {
  color,
  drawnLine,
  drawnLineShown,
  layout,
  media,
  MediaFrame,
  onward,
  onwardShown,
  space,
  Text,
  text,
  transition,
} from '@/design-system';
import { Link } from '@/i18n/navigation';

export type ServiceIndexItem = {
  id: string;
  title: string;
  excerpt?: string;
  href: string;
  imageSrc?: string;
};

/** Services as a list. On larger screens a photo beside it follows the row in focus; on small ones every row has its own. */
const ServiceIndex = ({ services }: { services: ServiceIndexItem[] }) => {
  const [activeId, setActiveId] = useState(services.find(({ imageSrc }) => imageSrc)?.id);

  return (
    <Layout>
      <Side aria-hidden='true'>
        <MediaFrame ratio='4 / 5'>
        {services.map(({ id, imageSrc }) =>
          imageSrc ? (
            <Picture
              key={id}
              src={imageSrc}
              alt=''
              preset='serviceIndex'
              $active={id === activeId}
            />
          ) : null
        )}
        </MediaFrame>
      </Side>
      <List>
        {services.map(({ id, title, excerpt, href, imageSrc }) => {
          const showPhoto = imageSrc ? () => setActiveId(id) : undefined;

          return (
            <li key={id}>
              <Row href={href} onPointerEnter={showPhoto} onFocus={showPhoto}>
                {imageSrc && (
                  <Thumbnail ratio='1'>
                    <Photo src={imageSrc} alt='' preset='thumbnail' />
                  </Thumbnail>
                )}
                <Name variant='heading' as='h3' tone='link'>
                  <Label>{title}</Label>
                </Name>
                {excerpt && <Text tone='muted'>{excerpt}</Text>}
              </Row>
            </li>
          );
        })}
      </List>
    </Layout>
  );
};

export default ServiceIndex;

const Layout = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
  gap: ${space[16]};
  align-items: start;

  ${media.down('lg')`
    grid-template-columns: minmax(0, 1fr);
  `}
`;

const Side = styled.div`
  position: sticky;
  top: calc(${layout.navHeight} + ${space[6]});

  /* Hidden pictures are never downloaded: they load lazily. */
  ${media.down('lg')`
    display: none;
  `}
`;

const Picture = styled(Photo)<{ $active: boolean }>`
  opacity: ${({ $active }) => ($active ? 1 : 0)};
  scale: ${({ $active }) => ($active ? 1 : 1.04)};
  ${transition(['opacity', 'scale'], 'slower', 'out')}
`;

const List = styled.ul`
  border-top: 1px solid ${color.border.subtle};
`;

/** On phones, where the large photo beside the list has no room. */
const Thumbnail = styled(MediaFrame)`
  grid-row: span 2;
  align-self: start;

  ${media.up('lg')`
    display: none;
  `}
`;

const Label = styled.span`
  ${drawnLine}
`;

const Name = styled(Text)`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${space[4]};

  &::after {
    ${onward}
  }

  /* Between its photo and its handle a long word has little room. */
  ${media.down('lg')`
    ${text.subheading}
    hyphens: auto;
    overflow-wrap: anywhere;
  `}
`;

const Row = styled(Link)`
  display: grid;
  gap: ${space[2]};
  padding: ${space[7]} 0;
  border-bottom: 1px solid ${color.border.subtle};

  p {
    max-width: 34rem;
  }

  ${media.down('lg')`
    padding: ${space[5]} 0;

    &:has(img) {
      grid-template-columns: 5.5rem minmax(0, 1fr);
      grid-template-rows: auto 1fr;
      column-gap: ${space[4]};
    }
  `}

  &:active ${Name}::after {
    ${onwardShown}
  }

  ${media.canHover`
    &:hover ${Label} {
      ${drawnLineShown}
    }

    &:hover ${Name}::after {
      ${onwardShown}
    }
  `}
`;
