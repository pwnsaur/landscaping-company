# Where things are

A line for each folder or file worth knowing before looking. `AGENTS.md` has the rules for every task, `.claude/rules/` those for one part of the code. When something moves or a new part comes, its line changes in the same pull request.

| Path | What |
|---|---|
| `docs/how-it-works.svg` | One-picture overview shown in the README. Edit it by hand when a step, service or path in it changes. |
| `docs/feel.md` | **How the site should feel.** Everything visual and every word follows from it. |
| `docs/review.md`, `docs/review-log.md`, `scripts/review/` | The standing review: how the whole site is looked over from time to time, what each review found, and the scripts it measures with (a fix can be checked with the same script that found it). A fix for a finding changes its line in the log. |
| `evals/` | Tasks that agents tripped over, done by the real Claude Code in throwaway copies and scored. Run it after changing `AGENTS.md`, a rule in `.claude/rules/`, a skill or a script that agents use; its README says how. |
| `src/design-system/` | **All visual decisions.** Tokens, primitives, mixins. Read its README before styling anything. |
| `src/app/[locale]/` | Routes. Pages compose templates + design-system primitives. `api/`, `sitemap.ts`, `robots.ts` and icons stay at `src/app/`. |
| `src/i18n/` | Locales and routing, locale-aware `Link`/router, message catalogues (`messages/{lv,en,ru}.json`), stored translations of CMS text (`content-translations.json`). |
| `src/lib/translation/` | Translation of Contentful content for `en`/`ru`: which fields (`units.ts`), stored translations then DeepL (`deepl.ts`), applying them (`localizeContent.ts`). |
| `src/components/brand/` | `Logo` wordmark and the leaf path. Favicon source: `src/app/icon.svg` (`npm run icons` rebuilds the PNG/ICO). |
| `src/components/meadow/` | Canvas meadow (home hero, footer). Scenes in `scenes.ts`; colours from `tokens.color.scene`. |
| `src/components/garden/` | Canvas garden on the home page (plot → plan → garden → evening while you scroll). Contents in metres: `plot.ts`; when things happen (`WHEN`) and where the camera is: `timeline.ts`; a file for each part that is drawn (`ground.ts`, `plan.ts`, `house.ts`, `planting.ts`, `evening.ts`); colours from `paint.garden`. |
| `src/components/landscape/` | Drawn landscapes: `Landscape` (morning, home hero), `Daybreak` (from a `Band`, the dark section on the home and About pages, to the light page), `Horizon` (evening, closes every page; `Dusk` draws it later on every new page, `src/utils/evening.ts`), forest edges (`treeline.ts`). |
| `src/components/landscape/Branch.tsx` | Branch dressed for the month. Hidden for now (only on `/design-system`). Its shape: `growBranch.ts`; colours from `tokens.color.branch`. |
| `src/components/landscape/Air.tsx` | Petals, lights or leaves in the evening sky that closes every page, by season; nothing in winter (`airEngine.ts`). |
| `src/components/contactForm/` | How the form looks (what it does is in `src/utils/hooks/useContactForm.ts`), the plant that grows beside it (`Plant.tsx`) and what the message is about (`Topic.tsx`, `src/lib/contactTopic.ts`). |
| `src/components/seasons/` | A year in the garden on the About page: one seeded tree (`tree.ts`), without a frame, stays in view and turns with the season whose jobs are being read (`engine.ts`, `src/lib/year.ts`). `specs.ts` says what makes each season; land, branches, foliage and what is in the air have a file each. Colours from `paint.seasons`. |
| `src/components/planting/` | The drawn scene at the top of the About page: a garden in the making and a robin (`engine.ts` places what `things.ts`, `sapling.ts` and `paintRobin.ts` draw), colours from `paint.planting`. |
| `src/components/craft/` | The quiet drawings beside the titles of the service pages, each from an ordinary place to what we make of it: `crafts.ts` says which service has which and how far it reaches, each scene has its own file (`scene.ts` explains the parts), pen lines, washes and leaves come from `ink.ts`, colours from `paint.craft`. |
| `src/components/home/` | Home page sections: hero, process, services along a stepping-stone path (`ServicePath`), projects. No client quotes here: they stand on the page of their own project. |
| `src/components/services/`, `projects/`, `contacts/` | What those pages are made of: `ServiceChapters` with the `Vine` growing between them, `OtherServices` (small photos at the end of a service page), `ProjectWalk` (all projects; its rhythm is in `src/lib/walk.ts`, the day that passes behind it in the page itself), `ProjectMosaic` (a few, on other pages), `ProjectFilter`, `ProjectCover`, `ContactsContent`. |
| `src/components/page/` | Shared page parts: `PageIntro`, `Prose`, `Band` (dark section), `Mosaic`, `Photo` (every content photo), `PhotoMorph`, `Arrival` and `Words` (how a page's text appears), `Unfolding` (leaves of a list open once on every visit and stay until the page is left; on phones also the lines under the titles of a short list of links), `AlsoLinks` (related pages in a short list), `EmptyState`, `ClosingCta`. |
| `src/components/` | Feature components (navigation, cards, contact form, gallery, lightbox). |
| `src/lib/contentfulData.ts` | CMS queries. All pages share one copy of the content (`shared`, tag `content`); lists get a `ListedProject`, without what only a project's own page shows, so a new field on a card goes into the `select` there and into that type. Content model: README "Content model". |
| `src/lib/env.ts` | The only place that reads the environment. Every value may be missing. |
| `src/lib/projects.ts`, `src/lib/siteSettings.ts` | Pure helpers for categories, related content and contact details. |
| `src/lib/mainPages.ts` | The pages in the menu: header, footer, sitemap, warm-up and revalidation read them here. |
| `src/lib/site.ts` | Site URL, `pageMetadata()` for every page's metadata, Contentful link-preview image helper. |
| `src/lib/imagePresets.ts` | `sizes`/`quality` per image slot. Components and warm-up must use the same preset; widths end just below a `deviceSizes` entry of `next.config.mjs`. |
| `src/i18n/localeRules.mjs` | Which address shows which language, and the 404 (`[locale]/nowhere`) for those that don't exist, as redirects and rewrites in `next.config.mjs`. There is no `proxy.ts`/middleware, on purpose: it would delay every page. |
| `src/design-system/fonts.ts` | The two typefaces, their files (`public/fonts/`) and which letters each file has. |
| `src/components/SiteWarmup.tsx` | Fetches the other pages and their first photos once the browser is idle. |
| `src/drawing/` | What every canvas stands on. `useDrawing` loads and starts it, `openStage` (`stage.ts`) sizes it and runs its clock: a drawing gives `onSize`, `step` and `draw` and never calls `requestAnimationFrame` itself. `breeze.ts` is the one wind on the site, made by scrolling and page changes (`Breeze`); new drawings read it with `breezeAt` instead of swaying on their own. `random.ts`: the same seed always grows the same plant. `ease.ts` and `curve.ts`: how things set off and settle, and soft lines through points; use these instead of writing them again. |
| `scripts/iphone/` | Trying the site on a real iPhone: the app with the finger (`app/`), what tries are written with (`phone.mjs`), tries worth keeping (`tries/`). How: the `iphone` skill in `.claude/skills/`. |
| `src/utils/` | What moves under a finger and then by itself (`movement.ts`), image warm-up, photos already seen (`shownPhotos.ts`), how a link was pressed (`linkPress.ts`), code only iPhones fetch (`iosPart.ts`), asking again for what the line dropped (`askAgain.ts`, `photoAgain.ts`), whether the page is walking by itself (`pageWalk.ts`), hooks. |
| `src/utils/pageChange/` | From one page to another: pages put back by the Back button, and the photo that stays on the screen on the way into a project and out of it. File by file in `.claude/rules/page-changes.md`. |
