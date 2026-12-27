---
paths:
  - "src/design-system/**"
  - "src/components/**/*.tsx"
  - 'src/app/**/*.tsx'
  - "public/fonts/**"
---

# Styling: what goes wrong here

The rules themselves are in `AGENTS.md` ("Styling rules") and `src/design-system/README.md`. These are the traps.

- Design-system primitives take plain props (`gap`, `variant`, `size`) and filter them from the DOM (`components/styleProps.ts`). Your own styled components use `$transient` props.
- `styled(Text)` and `as` work normally (Text is a styled component). When wrapping a plain React component with `styled()`, use `forwardedAs` instead of `as`.
- In server components, styled-components puts `<style>` tags beside the elements: `:first-child`/`:nth-child` match the wrong thing (use a `$prop`), and React's `<ViewTransition>` would name the tag instead of the element (use `PhotoMorph`). Styles of an extended primitive (`styled(Text)`) land in `:where()`, so element rules in `GlobalStyles` must stay in `:where()` too.
- `GlobalStyles` is not a `createGlobalStyle`: changing the language replaces the root layout, and colours would be undefined for a moment. Keep it flat CSS.
- A page change animates only if the page keeps its layout width, so nothing may overflow sideways, also at 320px and in Russian.
- The page reaches behind the camera of a phone held sideways (`viewport-fit=cover`). `layout.gutter` keeps clear of it; anything placed at an edge without it needs `env(safe-area-inset-*)`.
- Photos on the way to something else are `isSoft` (the `mist` mixin); everything on a project's own page is clear, also the card of the next project (`isClear`). No CSS filter for it: it would cost work while scrolling.
- Inside an SVG `<symbol>` colours go in `style`: rules that depend on what is around the symbol don't reach the copies `<use>` makes.
- A section with a background of its own tells the scrollbar beside it its colours with `besideBar` (`src/lib/besideBar.ts`).

## Typefaces

Fonts are our own files, not `next/font`. The small ones hold only the letters the site is written in; a new character in the messages may need adding to them (`fonts.test.ts` tells; how to cut them is in `fonts.ts`). Browsers keep them for a year: changed files go in a new folder (`public/fonts/v2`). Before changing a typeface, look at Ā Ē Ī Ū Ģ Ķ and Cyrillic at a large size (`/design-system`, Typography): several Google serifs draw Latvian macrons wrong.
