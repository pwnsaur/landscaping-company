'use client';

import type { Asset } from 'contentful';
import { useTranslations } from 'next-intl';
import { createContext, type ReactNode, use, useCallback, useRef, useState } from 'react';

import { getAssetDescription, getAssetImageData } from '@/utils/contentfulAsset';
import { canWarmImages, warmImage } from '@/utils/imageWarmup';
import { moveFocus } from '@/utils/moveFocus';

import Lightbox, { type LightboxImage } from './Lightbox';

type PhotoViewerProps = {
  /** The large photo at the top of the page: the first one in the viewer. */
  cover?: Asset;
  images: Asset[];
  /** What the photos show (the project title); used for alt text when an asset has no description. */
  label: string;
  /** The page with the photos on it (`usePhotos`). */
  children: ReactNode;
};

type Photos = {
  cover?: LightboxImage;
  /** The others. One that is the cover as well is not shown twice. */
  others: LightboxImage[];
  /** For the `<button>` around a photo: opens the viewer there. */
  opens: (photo: LightboxImage) => {
    type: 'button';
    ref: (node: HTMLButtonElement | null) => void;
    'aria-label': string;
    'aria-haspopup': 'dialog';
    onPointerEnter: () => void;
    onPointerDown: () => void;
    onFocus: () => void;
    onClick: () => void;
  };
};

const PhotosContext = createContext<Photos | null>(null);

/** The photos of the page around this component. */
export const usePhotos = () => {
  const photos = use(PhotosContext);
  if (!photos) throw new Error('usePhotos needs a <PhotoViewer> around it.');
  return photos;
};

/**
 * The full-screen viewer for all photos of a page. Every one of them opens in it, the cover too, so
 * nobody has to find out which do. Hovering, focusing or pressing a photo downloads its full-size
 * file, so the viewer usually opens already sharp.
 */
const PhotoViewer = ({ cover, images, label, children }: PhotoViewerProps) => {
  const t = useTranslations('projects');
  const [openAt, setOpenAt] = useState<number | null>(null);
  /** The photos on the page, in the order of the viewer. */
  const frames = useRef<(HTMLButtonElement | null)[]>([]);

  const assets = [...(cover ? [cover] : []), ...images.filter(({ sys }) => sys.id !== cover?.sys.id)];
  const usable = assets.flatMap((asset) => {
    const data = getAssetImageData(asset);
    return data ? [{ asset, data }] : [];
  });

  const photos: LightboxImage[] = usable.map(({ asset, data }, index) => {
    const description = getAssetDescription(asset);
    return {
      id: asset.sys.id,
      ...data,
      // Alt text: the asset's description from Contentful, else "{title}, photo 2 of 5".
      alt: description || t('photoAlt', { title: label, index: index + 1, total: usable.length }),
      caption: description,
    };
  });

  const frameOf = useCallback((index: number) => frames.current[index] ?? null, []);

  const handleClosed = useCallback(
    (index: number) => {
      setOpenAt(null);
      moveFocus(frameOf(index));
    },
    [frameOf]
  );

  const opens: Photos['opens'] = (photo) => {
    const index = photos.findIndex(({ id }) => id === photo.id);
    const warm = () => {
      if (canWarmImages()) void warmImage({ src: photo.src, preset: 'lightbox', decode: true });
    };

    return {
      type: 'button',
      ref: (node) => {
        frames.current[index] = node;
      },
      'aria-label': [t('openPhoto', { index: index + 1, total: photos.length }), photo.caption]
        .filter(Boolean)
        .join(': '),
      'aria-haspopup': 'dialog',
      onPointerEnter: warm,
      onPointerDown: warm,
      onFocus: warm,
      onClick: () => setOpenAt(index),
    };
  };

  return (
    <PhotosContext
      value={{
        cover: photos.find(({ id }) => id === cover?.sys.id),
        others: photos.filter(({ id }) => id !== cover?.sys.id),
        opens,
      }}
    >
      {children}
      {openAt !== null && (
        <Lightbox images={photos} startIndex={openAt} getThumbnail={frameOf} onClosed={handleClosed} />
      )}
    </PhotosContext>
  );
};

export default PhotoViewer;
