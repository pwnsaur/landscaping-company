'use client';

import type { Asset } from 'contentful';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useCallback, useRef, useState } from 'react';
import styled from 'styled-components';

import { Mosaic, MosaicItem } from '@/components/page/Mosaic';
import { MediaFrame, media, transition } from '@/design-system';
import { IMAGE_PRESETS } from '@/lib/imagePresets';
import { mosaicSpans } from '@/lib/mosaic';
import { getAssetImageData } from '@/utils/contentfulAsset';
import { canWarmImages, warmImage } from '@/utils/imageWarmup';

import Lightbox, { type LightboxImage } from './Lightbox';

type Props = {
  images: Asset[] | undefined;
  /** What the photos show (the project title); used for alt text when an asset has no description. */
  label?: string;
};

/**
 * Photo mosaic that opens the full-screen viewer. Hovering, focusing or pressing a
 * thumbnail downloads its full-size photo, so the viewer usually opens already sharp.
 */
const Gallery = ({ images, label }: Props) => {
  const t = useTranslations('projects');
  const [openAt, setOpenAt] = useState<number | null>(null);
  const thumbnails = useRef<(HTMLButtonElement | null)[]>([]);

  const usable = (images ?? []).flatMap((asset) => {
    const data = getAssetImageData(asset);
    return data ? [{ asset, data }] : [];
  });

  const photos: LightboxImage[] = usable.map(({ asset, data }, index) => {
    const description =
      typeof asset.fields.description === 'string' ? asset.fields.description.trim() : '';
    const position = { index: index + 1, total: usable.length };
    return {
      id: asset.sys.id,
      ...data,
      // Alt text: the asset's description from Contentful, else "{title} — photo 2 of 5".
      alt:
        description ||
        (label ? t('photoAlt', { title: label, ...position }) : t('photoAltUntitled', position)),
      caption: description || undefined,
    };
  });

  const spans = mosaicSpans(photos.length);
  const preset = (index: number) => {
    // With an odd number of photos the first one fills the row on smaller screens.
    if (index === 0 && photos.length % 2 === 1) return IMAGE_PRESETS.cardLarge;
    return IMAGE_PRESETS[spans[index] === 4 ? 'galleryTile' : 'galleryTileLarge'];
  };

  const warm = (index: number) => {
    const photo = photos[index];
    if (photo && canWarmImages()) warmImage({ src: photo.src, preset: 'lightbox', decode: true });
  };

  const getThumbnail = useCallback((index: number) => thumbnails.current[index] ?? null, []);

  const handleClosed = useCallback((index: number) => {
    setOpenAt(null);
    thumbnails.current[index]?.focus({ preventScroll: true });
  }, []);

  return (
    <>
      <Mosaic $dense>
        {photos.map((photo, index) => (
          <MosaicItem key={photo.id} index={index} total={photos.length}>
            <Thumbnail
              ref={(node: HTMLButtonElement | null) => {
                thumbnails.current[index] = node;
              }}
              as='button'
              type='button'
              aria-label={t('openPhoto', { index: index + 1, total: photos.length })}
              aria-haspopup='dialog'
              radius='md'
              onPointerEnter={() => warm(index)}
              onPointerDown={() => warm(index)}
              onFocus={() => warm(index)}
              onClick={() => setOpenAt(index)}
            >
              <ThumbnailImage
                src={photo.src}
                alt={photo.alt}
                fill
                quality={preset(index).quality}
                sizes={preset(index).sizes}
              />
            </Thumbnail>
          </MosaicItem>
        ))}
      </Mosaic>
      {openAt !== null && (
        <Lightbox
          images={photos}
          startIndex={openAt}
          getThumbnail={getThumbnail}
          onClosed={handleClosed}
        />
      )}
    </>
  );
};

export default Gallery;

const ThumbnailImage = styled(Image)`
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
