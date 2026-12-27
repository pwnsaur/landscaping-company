'use client';

import Image, { type ImageProps } from 'next/image';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';

import { mist, wantsStill } from '@/design-system';
import { IMAGE_PRESETS, type ImagePreset } from '@/lib/imagePresets';
import { isReturningVisit } from '@/utils/pageChange/pageReturn';
import { keepAskingForPhoto } from '@/utils/photoAgain';
import { noteShown, shownFile, wasShown } from '@/utils/shownPhotos';

import { usePhotoPreview } from './PhotoPreviewsProvider';

type PhotoProps = Omit<
  ImageProps,
  'src' | 'fill' | 'sizes' | 'quality' | 'ref' | 'loading' | 'decoding' | 'style' | 'fetchPriority'
> & {
  src: string;
  /** The slot it is shown in: decides how large a file is asked for. */
  preset: ImagePreset;
  /** In view when the page opens, without being its main photo (that one is `preload`). */
  eager?: boolean;
  /**
   * A photo on the way to something else lies in a thin mist (`mist` in the design system). Where
   * the photo is what the visitor came for, on the page of a project, it is shown as it is.
   */
  isSoft?: boolean;
};

const FOCUS = { duration: 450, easing: 'ease-out' };
/** A photo that arrives sooner than this is simply there. */
const AT_ONCE_MS = 150;

const behind = (url: string): CSSProperties => ({
  backgroundImage: `url("${url}")`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
});

/**
 * A photo that fills its frame (`MediaFrame`). It never pops in from nothing:
 * - on a page put back by the Back button it is there in the first frame;
 * - one that was already on screen in another size shows that file until its own arrives;
 * - any other shows a tiny blurred preview from the page's HTML, and comes into focus when it
 *   arrives.
 */
const Photo = ({ src, preset, preload, eager = false, isSoft = false, alt, ...props }: PhotoProps) => {
  // Put back, and it was there before. The others wait for the visitor again, however long the list is.
  const [isBack] = useState(() => isReturningVisit() && wasShown(src));
  const [standIn] = useState(() => shownFile(src));
  const preview = usePhotoPreview(src);
  const imageRef = useRef<HTMLImageElement>(null);
  const { sizes, quality } = IMAGE_PRESETS[preset];
  const placeholder = standIn ?? preview;

  useEffect(() => {
    const image = imageRef.current;
    if (!image) return;
    const note = () => noteShown(src, image);
    if (image.complete) note();
    // Stays on: a wider window loads a larger file.
    image.addEventListener('load', note);

    return () => image.removeEventListener('load', note);
  }, [src]);

  useEffect(() => keepAskingForPhoto(imageRef.current), [src]);

  useEffect(() => {
    const image = imageRef.current;
    if (standIn || !image?.animate || image.complete) return;
    if (wantsStill()) return;
    const since = performance.now();
    const focus = () => {
      const { top, bottom } = image.getBoundingClientRect();
      const isInView = bottom > 0 && top < window.innerHeight;
      if (!isInView || performance.now() - since < AT_ONCE_MS) return;
      image.animate({ filter: ['blur(12px)', 'blur(0)'] }, FOCUS);
    };
    image.addEventListener('load', focus, { once: true });

    return () => image.removeEventListener('load', focus);
  }, [standIn]);

  return (
    <>
      <Image
        {...props}
        src={src}
        alt={alt}
        ref={imageRef}
        fill
        sizes={sizes}
        quality={quality}
        preload={preload}
        {...(preload && { fetchPriority: 'high' })}
        {...(!preload && (eager || isBack) && { loading: 'eager' })}
        {...(isBack && { decoding: 'sync' })}
        style={placeholder ? behind(placeholder) : undefined}
      />
      {isSoft && (
        <Mist style={preview ? ({ '--glow': `url("${preview}")` } as CSSProperties) : undefined} />
      )}
    </>
  );
};

export default Photo;

export const Mist = styled.span`
  ${mist}
`;
