'use client';

import type { Asset } from 'contentful';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useCallback, useRef, useState } from 'react';
import styled from 'styled-components';

import { Grid, MediaFrame, media, transition } from '@/design-system';
import { IMAGE_PRESETS } from '@/lib/imagePresets';
import { getAssetImageData } from '@/utils/contentfulAsset';
import { canWarmImages, warmImage } from '@/utils/imageWarmup';

import Lightbox, { type LightboxImage } from './Lightbox';

type Props = {
  images: Asset[] | undefined;
  /** What the photos show (the project title); used for alt text when an asset has no description. */
  label?: string;
};

/**
 * Photo grid that opens the full-screen viewer. Hovering, focusing or pressing a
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
      <Grid min='20rem' gap={5}>
        {photos.map((photo, index) => (
          <Thumbnail
            key={photo.id}
            ref={(node: HTMLButtonElement | null) => {
              thumbnails.current[index] = node;
            }}
            as='button'
            type='button'
            aria-label={t('openPhoto', { index: index + 1, total: photos.length })}
            aria-haspopup='dialog'
            ratio='3 / 2'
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
              quality={IMAGE_PRESETS.gallery.quality}
              sizes={IMAGE_PRESETS.gallery.sizes}
            />
          </Thumbnail>
        ))}
      </Grid>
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
  padding: 0;
  cursor: zoom-in;

  ${media.canHover`
    &:hover ${ThumbnailImage} {
      transform: scale(1.04);
    }
  `}
`;
