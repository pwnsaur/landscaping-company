import { type Drawing, testDrawings } from '@/drawing/__mocks__/testDrawings';

import { growGarden } from '../engine';

/** An element that the page has scrolled to `top`, in px from the top of the screen. */
const elementAt = (top: number, height: number) => {
  const element = document.createElement('div');
  Object.defineProperty(element, 'offsetHeight', { value: height });
  element.getBoundingClientRect = () => new DOMRect(0, top, 300, height);
  return element;
};

/** On its way in, the walk, the plan, the works, the plants, the evening. */
const MOMENTS = [-0.3, 0.1, 0.35, 0.6, 0.75, 1];

testDrawings(
  MOMENTS.map((progress): Drawing => ({
    name: `the garden at ${progress}`,
    size: { width: 1200, height: 700 },
    open: (canvas) => {
      canvas.style.setProperty('--garden-held', '1');
      const track = elementAt(-progress * (4000 - window.innerHeight), 4000);
      return growGarden(canvas, { track, text: elementAt(5000, 100), onStory: () => {} });
    },
  }))
);
