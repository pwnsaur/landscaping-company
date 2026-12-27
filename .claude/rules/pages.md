---
paths:
  - "src/app/**"
  - "src/components/page/**"
  - "src/components/landscape/**"
---

# Pages

- Every page exports `generateMetadata` returning `await pageMetadata({ locale, ... })`. Next replaces `openGraph` per page, so partial objects drop tags.
- A page that finds nothing returns `<Missing />` (`src/app/[locale]/Missing.tsx`) and never calls `notFound()` itself: Next would send an empty page that only a script can fill. The status is only right on pages built ahead, as all of ours are; `npm run dev` answers 200.
- Every page is statically prerendered in all three languages with ISR (15 min). `npx next build` shows which routes are static.
- `ClosingCta`/`Horizon` must be the last child of `Page`: it cancels the page's bottom padding to meet the footer.
- No `Intl` formatting or plural messages in client components that every visitor loads: the first use costs a slow phone about 45 ms. Write the text on the server and pass it down (`shownLabels` in `ProjectFilter`).
- Whatever is placed near the end of a page and appears while scrolling must still come up far enough on every screen, or it never finishes.
