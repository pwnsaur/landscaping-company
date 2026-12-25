import { wantsStill } from '@/design-system';

/**
 * Glides to the top of the page (jumps with reduced motion). Smooth scrolling is asked for here
 * and never set on `html` in CSS: there browsers also apply it when Back restores the scroll
 * position, and the visitor watches the whole page fly by.
 */
export const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: wantsStill() ? 'auto' : 'smooth' });
};
