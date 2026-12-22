import { ViewTransition, type ReactNode } from 'react';

type PhotoMorphProps = {
  /** The same on both pages, and used once per page: `project-<slug>`, `service-<slug>`. */
  name: string;
  /** For a full-width photo clipped to the container (see `clipToContainer`). */
  isCover?: boolean;
  children: ReactNode;
};

/**
 * Carries a photo across a navigation: the picture in a card grows into the cover of the page
 * it opens. Browsers without view transitions just change page. Timing: `::view-transition-*`
 * in the design system's GlobalStyles.
 */
const PhotoMorph = ({ name, isCover = false, children }: PhotoMorphProps) => (
  <ViewTransition name={name} share={isCover ? 'photo cover' : 'photo'} default='none'>
    {/*
      A plain element of its own: in server components styled-components puts a <style> tag
      beside the photo, and React would give the shared name to that tag instead.
    */}
    <div>{children}</div>
  </ViewTransition>
);

export default PhotoMorph;
