---
paths:
  - "src/**/__tests__/**"
  - "src/**/__mocks__/**"
  - "jest.*"
  - "src/utils/test-utils.tsx"
---

# Tests

- Tests say what a visitor gets (roles, names, where a link leads), never a snapshot of the markup.
- `jest.mock()` needs relative paths (SWC only rewrites `@/` in imports). Tests render with Latvian messages via `@/utils/test-utils`.
- They never see `.env.local`: what a test needs from the environment it sets itself.
- jsdom has no layout and no Web Animations: the photo viewer skips its animations there, so tests see the end state at once.
- Drawings are tested on a stand-in canvas (`src/drawing/__mocks__/paper.ts`). What each has to hold to is in `testDrawings.ts` beside it, and a new engine needs only a list of the moments to try.
- The floors of `npm run check` count every file, also one no test loads (`npm run test:coverage` shows them all).
