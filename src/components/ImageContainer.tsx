'use client';

import { Asset } from 'contentful';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import styled from 'styled-components';

import { Grid, MediaFrame, media, transition } from '@/design-system';
import { IMAGE_PRESETS } from '@/lib/imagePresets';
import { getAssetImageData } from '@/utils/contentfulAsset';
import useBodyScrollLock from '@/utils/hooks/useBodyScrollLock';
import ZoomedImage from '@components/ZoomedImage';

type Props = {
  images: Asset[] | undefined;
  /** What the photos show (the project title); used for alt text when an asset has no description. */
  label?: string;
};

type ImageWithData = {
  id: string;
  alt: string;
  imageData: {
    src: string;
    width: number;
    height: number;
  };
};

const ImageContainer = ({ images, label }: Props) => {
  const t = useTranslations('projects');
  const [zoomedImageIndex, setZoomedImageIndex] = useState<number | null>(null);

  /** Alt text: the asset's description from Contentful, else "{title} — photo 2 of 5". */
  const describe = (asset: Asset, index: number, total: number) => {
    const description = asset.fields.description;
    if (typeof description === 'string' && description.trim()) return description.trim();
    const position = { index: index + 1, total };
    return label ? t('photoAlt', { title: label, ...position }) : t('photoAltUntitled', position);
  };
  const withData = (images ?? [])
    .map((asset) => ({ asset, imageData: getAssetImageData(asset) }))
    .filter((item): item is { asset: Asset; imageData: NonNullable<typeof item.imageData> } =>
      item.imageData !== null
    );
  const imagesWithData: ImageWithData[] = withData.map(({ asset, imageData }, index) => ({
    id: asset.sys.id,
    alt: describe(asset, index, withData.length),
    imageData,
  }));

  useBodyScrollLock(zoomedImageIndex !== null);

  const handleClick = (index: number) => {
    setZoomedImageIndex(index);
  };

  const handleClose = () => {
    setZoomedImageIndex(null);
  };

  const navigateImage = (direction: number) => {
    setZoomedImageIndex((currentIndex) => {
      if (currentIndex === null || !imagesWithData.length) {
        return currentIndex;
      }

      const nextIndex = currentIndex + direction;

      if (nextIndex < 0 || nextIndex >= imagesWithData.length) {
        return currentIndex;
      }

      return nextIndex;
    });
  };

  useEffect(() => {
    if (
      zoomedImageIndex !== null &&
      (zoomedImageIndex < 0 || zoomedImageIndex >= imagesWithData.length)
    ) {
      setZoomedImageIndex(null);
    }
  }, [imagesWithData.length, zoomedImageIndex]);

  useEffect(() => {
    if (zoomedImageIndex === null) {
      return;
    }

    const handleKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setZoomedImageIndex(null);
      } else if (e.key === 'ArrowLeft') {
        setZoomedImageIndex((currentIndex) => {
          if (currentIndex === null) {
            return currentIndex;
          }

          return currentIndex > 0 ? currentIndex - 1 : currentIndex;
        });
      } else if (e.key === 'ArrowRight') {
        setZoomedImageIndex((currentIndex) => {
          if (currentIndex === null) {
            return currentIndex;
          }

          return currentIndex < imagesWithData.length - 1
            ? currentIndex + 1
            : currentIndex;
        });
      } else if (e.key === 'Escape') {
        handleClose();
      }
    };

    window.addEventListener('keydown', handleKeydown);

    return () => {
      window.removeEventListener('keydown', handleKeydown);
    };
  }, [zoomedImageIndex, imagesWithData.length]);

  return (
    <>
      <Grid min='20rem' gap={5}>
        {imagesWithData.map((image, index) => (
          <ImageWrapper
            key={image.id}
            as='button'
            type='button'
            aria-label={t('openPhoto', { index: index + 1, total: imagesWithData.length })}
            ratio='3 / 2'
            radius='md'
            onClick={() => handleClick(index)}
          >
            <StyledImage
              src={image.imageData.src}
              alt={image.alt}
              fill
              quality={IMAGE_PRESETS.gallery.quality}
              sizes={IMAGE_PRESETS.gallery.sizes}
            />
          </ImageWrapper>
        ))}
      </Grid>
      {zoomedImageIndex !== null && imagesWithData[zoomedImageIndex] && (
        <ZoomedImage
          src={imagesWithData[zoomedImageIndex].imageData.src}
          alt={imagesWithData[zoomedImageIndex].alt}
          width={imagesWithData[zoomedImageIndex].imageData.width}
          height={imagesWithData[zoomedImageIndex].imageData.height}
          close={handleClose}
          previous={() => navigateImage(-1)}
          next={() => navigateImage(1)}
          zoomedImageIndex={zoomedImageIndex}
          imagesLength={imagesWithData.length}
        />
      )}
    </>
  );
};

export default ImageContainer;

const StyledImage = styled(Image)`
  ${transition('transform', 'slower', 'emphasized')}
`;

const ImageWrapper = styled(MediaFrame)`
  display: block;
  padding: 0;
  cursor: zoom-in;

  ${media.canHover`
    &:hover ${StyledImage} {
      transform: scale(1.04);
    }
  `}
`;
