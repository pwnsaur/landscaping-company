'use client';

import { useEffect } from 'react';

import { tokens } from '@/design-system';
import { usePathname } from '@/i18n/navigation';
import { colourAt, type Stop } from '@/lib/besideBar';

/** The colour at half the height of the screen: a scrollbar can only have one. */
const colourBeside = () => {
  const middle = window.innerHeight / 2;
  const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
  let colour: string = tokens.color.bg.canvas;

  // In the order of the page: a section inside another lies on top of it.
  for (const section of document.querySelectorAll<HTMLElement>('[data-beside-bar]')) {
    const { top, bottom, height } = section.getBoundingClientRect();
    if (top > middle || bottom <= middle) continue;
    colour = colourAt(JSON.parse(section.dataset.besideBar!) as Stop[], middle - top, height, rem, colour);
  }

  return colour;
};

/**
 * A scrollbar that takes room of its own (Windows, or a Mac with a mouse) would be a pale strip
 * beside every coloured section. It takes their colour instead, as they pass. Sections say what
 * they look like with `besideBar`. Shows nothing.
 */
const BesideBar = () => {
  const path = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    let frame = 0;
    let shown = root.style.getPropertyValue('--beside-bar');

    const colour = () => {
      frame = 0;
      // Nothing beside the page: the bar lies over it (phones, trackpads).
      const next = window.innerWidth > root.clientWidth ? colourBeside() : '';
      if (next === shown) return;
      shown = next;
      root.style.setProperty('--beside-bar', next);
    };
    const soon = () => {
      frame ||= requestAnimationFrame(colour);
    };

    soon();
    window.addEventListener('scroll', soon, { passive: true });
    window.addEventListener('resize', soon);
    // A page that has grown.
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(soon);
    observer?.observe(document.body);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', soon);
      window.removeEventListener('resize', soon);
      observer?.disconnect();
    };
  }, [path]);

  return null;
};

export default BesideBar;
