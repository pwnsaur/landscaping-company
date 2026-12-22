import { media } from '@/design-system';

/**
 * Glides to the top of the page (jumps with reduced motion). Smooth scrolling is asked for here
 * and never set on `html` in CSS: there browsers also apply it when Back restores the scroll
 * position, and the visitor watches the whole page fly by.
 */
export const scrollToTop = () => {
  const isStill = window.matchMedia(media.query.reducedMotion).matches;
  window.scrollTo({ top: 0, behavior: isStill ? 'auto' : 'smooth' });
};
