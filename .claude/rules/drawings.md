---
paths:
  - "src/drawing/**"
  - "src/components/{garden,meadow,seasons,planting,craft,landscape}/**"
  - "src/design-system/paint.ts"
---

# Drawings

A pull request that changes any of this waits for the review thread (`AGENTS.md`, "Pull requests").

- Every canvas stands on `src/drawing/`: `useDrawing` loads and starts it, `openStage` (`stage.ts`) sizes it and runs its one clock. A drawing gives `onSize`, `step` and `draw` and never calls `requestAnimationFrame` itself.
- There is one wind (`breeze.ts`), made by scrolling and page changes. New drawings read it with `breezeAt` instead of swaying on their own.
- Use `ease.ts` and `curve.ts` for how things set off and settle and for soft lines, and `random.ts` for chance: the same seed always grows the same plant.
- Colours come from `paint.*` or `tokens.color.scene`, never from CSS variables: a canvas can't read them.
- With reduced motion a drawing is one still, finished picture. On a page put back by the Back button it is finished from the first frame.
- A drawing beside the title of a service (`craft/`) shows an ordinary place at `done` 0, never an empty page. It has clearly changed after about six seconds, and the next thing begins while the last one settles, so nothing waits. A new service needs a line in `crafts.ts`; without one it gets the flowers.
- No snow over the meadow in winter: over the green it looked wrong, so the evening air is clear then.
- A change that should not show has to prove it. Build before and after, serve both and compare them pixel by pixel: `scripts/review/drawings.mjs` (it says how at its top). A new engine gets a test like the others (`src/drawing/__mocks__/testDrawings.ts`).
