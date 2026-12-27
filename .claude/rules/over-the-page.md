---
paths:
  - "src/components/navigation/**"
  - "src/components/gallery/**"
  - "src/components/{BackToTop,Layout,Ground}.tsx"
  - "src/components/home/Process.tsx"
  - "src/components/seasons/Seasons.tsx"
  - "src/components/projects/{ProjectFilter.tsx,cardsGlide.ts}"
  - "src/design-system/wholeScreen.ts"
  - "src/design-system/mixins.ts"
  - "src/design-system/components/**"
  - "src/utils/pageChange/{pageSheet,photoSheet}.ts"
  - "src/utils/{iosPart,movement}.ts"
---

# What lies over the page or is held on the screen

- What lies over the page (dialogs, drawers, floating buttons) must render through `Portal` from `@/design-system`. `Reveal` animates `transform`, which makes any ancestor a containing block for `position: fixed`.
- Safari on iPhones ends everything `position: fixed`, everything `sticky` that isn't inside `aroundHeld`, and every view transition at its address bar, and fills the strip behind the bar with one colour. The page must go on there: whole screens are `WholeScreen`, what is held is `heldInPlace` inside `aroundHeld`, and what a view transition does has another way on iPhones (`isIos`: `pageSheet.ts`, `cardsGlide.ts`; fetched with `iosPart`, so nobody else pays for it, and until it is there the page simply changes). `architecture.test.ts` holds this. After a change to it: `scripts/iphone/tries/strip.mjs` on the iPhone, when the owner offers it.
- Only the footer turns `html` and `body` dark (`Ground`), never a dark section in between: Safari may paint its address bar with the colour of `body`.

## The bar at the top

Under a finger it is moved by the browser, not by a script; without one it keeps to the screen and slides by itself (`components/navigation/barMovement.ts` explains how). Try a change to it with both. Don't give it a `transform` of its own or put it in anything that clips or scrolls.

## Swipes

They listen to touch events, not pointer events: Safari on iPhones takes the pointer away as soon as a sideways swipe is slightly slanted. There the page is also told not to scroll along once a swipe has begun (`useDrawerSwipe.ts`). Form fields, the photo viewer and rows that scroll sideways keep their own gestures. A swipe from the left edge of an iPhone is Safari's Back, but the page gets the beginning of it too: whatever follows a finger leaves it alone (`isBackSwipe` in `utils/movement.ts`).
