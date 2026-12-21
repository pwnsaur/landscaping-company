'use client';

import Image from 'next/image';
import { useState } from 'react';
import styled from 'styled-components';

import {
  color,
  icon,
  layout,
  media,
  MediaFrame,
  space,
  Text,
  transition,
} from '@/design-system';
import { Link } from '@/i18n/navigation';
import { IMAGE_PRESETS } from '@/lib/imagePresets';

export type ServiceIndexItem = {
  id: string;
  title: string;
  excerpt?: string;
  href: string;
  imageSrc?: string;
};

/** Services as a reading list. On larger screens a photo beside it follows the row in focus. */
const ServiceIndex = ({ services }: { services: ServiceIndexItem[] }) => {
  const [activeId, setActiveId] = useState(services.find(({ imageSrc }) => imageSrc)?.id);

  return (
    <Layout>
      <Photos ratio='4 / 5' aria-hidden='true'>
        {services.map(({ id, imageSrc }) =>
          imageSrc ? (
            <Photo
              key={id}
              src={imageSrc}
              alt=''
              fill
              sizes={IMAGE_PRESETS.serviceIndex.sizes}
              quality={IMAGE_PRESETS.serviceIndex.quality}
              $active={id === activeId}
            />
          ) : null
        )}
      </Photos>
      <List>
        {services.map(({ id, title, excerpt, href, imageSrc }) => {
          const showPhoto = imageSrc ? () => setActiveId(id) : undefined;

          return (
            <li key={id}>
              <Row href={href} onPointerEnter={showPhoto} onFocus={showPhoto}>
                <Name variant='heading' as='h3'>
                  {title}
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

const Photos = styled(MediaFrame)`
  position: sticky;
  top: calc(${layout.navHeight} + ${space[6]});

  /* Hidden pictures are never downloaded: they load lazily. */
  ${media.down('lg')`
    display: none;
  `}
`;

const Photo = styled(Image)<{ $active: boolean }>`
  opacity: ${({ $active }) => ($active ? 1 : 0)};
  scale: ${({ $active }) => ($active ? 1 : 1.04)};
  ${transition(['opacity', 'scale'], 'slower', 'out')}
`;

const List = styled.ul`
  border-top: 1px solid ${color.border.subtle};
`;

const Name = styled(Text)`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${space[4]};

  &::after {
    ${icon('arrowRight')}
    width: 0.8em;
    height: 0.8em;
    color: ${color.text.link};
    opacity: 0.45;
    ${transition(['opacity', 'translate'], 'slow', 'out')}
  }
`;

const Row = styled(Link)`
  display: grid;
  gap: ${space[2]};
  padding: ${space[7]} 0;
  border-bottom: 1px solid ${color.border.subtle};

  p {
    max-width: 34rem;
  }

  ${media.canHover`
    &:hover ${Name}::after {
      opacity: 1;
      translate: -0.35em 0;
    }
  `}
`;
