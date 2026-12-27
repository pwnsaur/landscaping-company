'use client';

import styled from 'styled-components';

import { Mosaic, MosaicItem } from '@/components/page/Mosaic';
import Photo from '@/components/page/Photo';
import { MediaFrame, media, transition } from '@/design-system';
import { mosaicSpans } from '@/lib/mosaic';

import { usePhotos } from './PhotoViewer';

/** The photos of the `PhotoViewer` around it, without the cover, as a mosaic. Each opens the viewer. */
const Gallery = () => {
  const { others: photos, opens } = usePhotos();

  const spans = mosaicSpans(photos.length);
  const preset = (index: number) => {
    if (photos.length === 1) return 'galleryOnly';
    // With an odd number of photos the first one fills the row on smaller screens.
    if (index === 0 && photos.length % 2 === 1) return 'galleryFirst';
    return spans[index] === 4 ? 'galleryTile' : 'galleryTileLarge';
  };

  return (
    <Mosaic $dense>
      {photos.map((photo, index) => (
        <MosaicItem key={photo.id} index={index} total={photos.length}>
          <Thumbnail as='button' radius='md' {...opens(photo)}>
            <ThumbnailImage src={photo.src} alt={photo.alt} preset={preset(index)} />
          </Thumbnail>
        </MosaicItem>
      ))}
    </Mosaic>
  );
};

export default Gallery;

const ThumbnailImage = styled(Photo)`
  ${transition('transform', 'slower', 'emphasized')}
`;

const Thumbnail = styled(MediaFrame)`
  display: block;
  aspect-ratio: var(--mosaic-ratio);
  padding: 0;
  cursor: zoom-in;

  ${media.canHover`
    &:hover ${ThumbnailImage} {
      transform: scale(1.04);
    }
  `}
`;
