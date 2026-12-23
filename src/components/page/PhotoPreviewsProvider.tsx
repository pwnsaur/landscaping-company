'use client';

import { createContext, type ReactNode, useContext, useMemo } from 'react';

import { type PhotoPreviews, previewKey } from '@/utils/photoPreviews';

const PreviewsContext = createContext<PhotoPreviews>({});

type PhotoPreviewsProviderProps = {
  /** From `getPhotoPreviews`. Added to the ones already provided further up. */
  previews: PhotoPreviews;
  children: ReactNode;
};

/** Every `Photo` inside shows its preview until the file has arrived: no frame is ever empty. */
const PhotoPreviewsProvider = ({ previews, children }: PhotoPreviewsProviderProps) => {
  const inherited = useContext(PreviewsContext);
  const all = useMemo(() => ({ ...inherited, ...previews }), [inherited, previews]);

  return <PreviewsContext value={all}>{children}</PreviewsContext>;
};

export default PhotoPreviewsProvider;

export const usePhotoPreview = (src: string) => {
  const data = useContext(PreviewsContext)[previewKey(src)];
  return data && `data:image/webp;base64,${data}`;
};
