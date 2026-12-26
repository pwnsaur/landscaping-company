<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Brasika site — working guide

Marketing site for a Latvian landscaping company. Next.js 16 App Router, React 19, styled-components 6, Contentful CMS, next-intl, TypeScript 7. The site is in **Latvian (source, correct diacritics: ā, ē, ī, ū, č, ģ, ķ, ļ, ņ, š, ž), English and Russian**.

## Commands

```bash
npm run dev        # dev server, http://localhost:4000 (taken by another folder? npx next dev -p 4002)
npm run latest     # http://localhost:4040, passes on to the folder edited last; the owner looks at work here
npm run latest:prod # builds the folder edited last and serves it on http://localhost:4001
npm run check      # tsc + eslint + jest with coverage floors — run before every commit
npm run start      # production build + server, http://localhost:4001
npm run look       # pictures of pages side by side on one sheet, in a few seconds: npm run look -- /about --width 390,1280 --at 50%
npm run layout     # every page, width and language in a real browser: finds layout problems (after npm run latest:prod)
npm run weigh      # build, then weigh every kind of page against its limit
npm run iphone     # the site on the owner's real iPhone, with real touches; read .claude/skills/iphone/SKILL.md first
npm run walk       # the ways through the site in a real browser, as GitHub does (a build on port 4055, REVIEW_OUT=<scratch folder>)
```

If `node`/`npm` fail with `_volta_run_tool: command not found`, the shell's Volta wrapper is broken: prefix commands with `PATH="$HOME/.volta/bin:$PATH"` and call them via `command npm …`.

## Map

| Path | What |
|---|---|
| `docs/how-it-works.svg` | One-picture overview shown in the README. Edit it by hand when a step, service or path in it changes. |
| `docs/feel.md` | **How the site should feel.** Everything visual and every word follows from it. |
| `docs/review.md`, `docs/review-log.md`, `scripts/review/` | The standing review: how the whole site is looked over from time to time, what each review found, and the scripts it measures with (a fix can be checked with the same script that found it). A fix for a finding changes its line in the log. |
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
| `src/components/contactForm/` | The form, the plant that grows beside it (`Plant.tsx`) and what the message is about (`Topic.tsx`, `src/lib/contactTopic.ts`). |
| `src/components/seasons/` | A year in the garden on the About page: one seeded tree (`tree.ts`), without a frame, stays in view and turns with the season whose jobs are being read (`engine.ts`, `src/lib/year.ts`). `specs.ts` says what makes each season; land, branches, foliage and what is in the air have a file each. Colours from `paint.seasons`. |
| `src/components/planting/` | The drawn scene at the top of the About page: a garden in the making and a robin (`engine.ts` places what `things.ts`, `sapling.ts` and `paintRobin.ts` draw), colours from `paint.planting`. |
| `src/components/craft/` | The quiet drawings beside the titles of the service pages, each from an ordinary place to what we make of it: `crafts.ts` says which service has which and how far it reaches, each scene has its own file (`scene.ts` explains the parts), pen lines, washes and leaves come from `ink.ts`, colours from `paint.craft`. |
| `src/components/home/` | Home page sections: hero, process, services along a stepping-stone path (`ServicePath`), projects. No client quotes here: they stand on the page of their own project. |
| `src/components/services/`, `projects/`, `contacts/` | What those pages are made of: `ServiceChapters` with the `Vine` growing between them, `OtherServices` (small photos at the end of a service page), `ProjectWalk` (all projects; its rhythm is in `src/lib/walk.ts`, the day that passes behind it in the page itself), `ProjectMosaic` (a few, on other pages), `ProjectFilter`, `ProjectCover`, `ContactsContent`. |
| `src/components/page/` | Shared page parts: `PageIntro`, `Prose`, `Band` (dark section), `Mosaic`, `Photo` (every content photo), `PhotoMorph`, `Arrival` and `Words` (how a page's text appears), `Unfolding` (leaves of a list open once and stay; on phones also the lines under the titles of a short list of links), `AlsoLinks` (related pages in a short list), `EmptyState`, `ClosingCta`. |
| `src/components/` | Feature components (navigation, cards, contact form, gallery, lightbox). |
| `src/lib/contentfulData.ts` | CMS queries (wrapped in React `cache`). Content model: README "Content model". |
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
| `src/utils/` | What moves under a finger and then by itself (`movement.ts`), image warm-up, photos already seen (`shownPhotos.ts`), the photo that stays on the screen while the page changes (`photoTravel.ts`, `photoPlace.ts`, on its sheet `photoSheet.ts`, and for iPhones `pageSheet.ts`), code only iPhones fetch (`iosPart.ts`), pages put back by the Back button (`pageReturn.ts`), where on a page somebody is (`pagePlace.ts`), whether the page is walking by itself (`pageWalk.ts`), hooks. |

## Structure

`app` → `components` → `drawing` → `utils` → `design-system` → `lib` → `i18n`. Each uses only what comes after it, nothing goes round in circles, and `src/__tests__/architecture.test.ts` holds all of it. When it fails, move the code to the layer it belongs to; don't widen the rule. `lib` is what the site knows (content, addresses, rules, texts): nothing in it needs a page, so the server can use all of it. `utils` is what happens in the browser: scrolling, focus, Back, photos on their way, sending the form.

Names that script and styles share only by spelling (`--garden-held`, `data-portal`, view transitions) are held by `src/__tests__/names.test.ts`.

## The feel

**The kernel is beauty.** The owner's word for what everything else grows from. When two ways both work, take the more beautiful one; when something works and isn't beautiful, it isn't finished.

The site should feel **alive, like a garden**, and understated and elegant at the same time: warm, inviting, harmonic, a little enchanted. It invites and gently suggests; it never pushes. The owner loves this and wants more of it, so look for a fitting touch in whatever you build: growing, unfolding, swaying, answering the visitor or the season. Never tacky, flashy or in the way.

**Read `docs/feel.md` before any visual work.** The point everything else follows from: the site is a first taste of the garden, and that feeling runs through every element like a vine and connects them ("The first taste of the garden"). Filter every decision through it. The page is our design language in feelings: the one sentence, why the opening of the home page works (the owner's favourite and the measure for the rest), the feeling each part of a visit gives, what was tried and rejected, where each page stands, and the questions to ask before calling something done. Update "Where the pages stand" when you change a page. Check ideas for movement against "Alive, not animated" in `src/design-system/README.md`; when in doubt, make it smaller or leave it out.

## Styling rules (enforced by ESLint)

1. Import visual building blocks from `@/design-system` only.
2. No raw colours, font sizes/families, spacing, z-indexes or durations in components — use tokens (`color.*`, `text.*`, `distance.*`, `space[n]`, `layout.*`, `z.*`, `transition()`). The lint error names the replacement.
3. Text goes through `<Text variant>`; buttons through `ButtonLink`/`Button`/`TextLink`; icons through `<Icon>`/`IconButton`; layout through `Page`, `Container`, `Stack`, `Inline`, `Grid`, `Split`.
   The room between two things says what they are to each other: `gap='same' | 'close' | 'next' | 'apart' | 'section'` (`distance.*` in CSS). `space[n]` is only for the inside of one element. See "Distances" in `src/design-system/README.md`.
4. Dark sections use the `theme.inverse` mixin; components inside adapt on their own. Don't add "on dark" props or colours.
5. How a thing answers a pointer and a finger goes through the `hover` mixin; with `media.canHover`, write the look for `:active` beside it, or a phone gets no answer at all. Focus styling is global, don't add your own.
6. Need a value that doesn't exist? Add a semantic token in `src/design-system/tokens.ts` (with a comment saying what it's for), then use it. Don't inline it.
7. Things look like what they do: the `onward` handle and the `titleLine` on everything that opens a page and on nothing else, cream to write on, no white and no bright red. See "It shows how it works" in `src/design-system/README.md`.
8. Text content sits on the page; `Surface` (a boxed panel) is only for interactive groups like the form.

## Languages

1. Never hard-code visitor-facing text. Add a key to `src/i18n/messages/lv.json` **and** write the English (`en.json`, British) and Russian (`ru.json`, polite «Вы») versions in the same change. `messages.test.ts` fails if keys or `{placeholders}` differ.
2. Read text with `useTranslations('namespace')` (client components and non-async server components) or `await getTranslations('namespace')` / `await getLocale()` (async server components and `generateMetadata`).
   Client components only have the texts their page sends: name the namespace in `<Texts of={['form']}>` (`src/i18n/Texts.tsx`) around the page. Header, menu and footer texts are always there. `architecture.test.ts` tells when one is missing or no longer needed.
3. Links: `Link`/`useRouter`/`usePathname` from `@/i18n/navigation` (ESLint enforces it); `ButtonLink`/`TextLink` are already locale-aware. Write paths without a locale (`/projects`); for absolute URLs, JSON-LD and breadcrumbs use `localizedPath(locale, path)`.
4. Contentful data: call `getProjects(locale)` etc. Translations of CMS text live in `src/i18n/content-translations.json` (keyed by the Latvian text); DeepL fills gaps at runtime if configured. After content changes in Contentful, run `npm run translations`; if texts are missing, `--missing` lists them, translate them yourself to the same standard and `--merge` the file. New translatable fields go in `src/lib/translation/units.ts`. Category names come from the `categories` messages.
5. All three languages address the visitor politely: Latvian «jūs» (lower case), Russian «Вы». Keep it plain and warm, never stiff. Talk to the visitor, not about «the client».
6. No long dashes (`—`, or `–` between words) in anything a visitor reads, in any language and in Contentful too: the owner finds they read as written by a bot. Make it two sentences, or use a comma or a colon; if a dash must stay, a plain `-` with plain spaces around it. `src/lib/typeset.ts` shortens any that slip through and keeps a dash from starting a line. Ranges keep theirs: `8:00–17:00`.

## Verifying changes

- Drawings: a change that should not show has to prove it. Build before and after, serve both and compare them pixel by pixel: `scripts/review/drawings.mjs` (it says how at its top). A new engine gets a test like the others (`src/drawing/__mocks__/testDrawings.ts`).
- Tests say what a visitor gets (roles, names, where a link leads), never a snapshot of the markup.
- Visual: open `http://localhost:4000/design-system` (dev only) for tokens/components, then the affected pages at desktop (1280px) and mobile (375px), in Latvian and at least one of `/en`, `/ru` (Russian runs longest).
- Looking at a page: `npm run look` (what it can do is at its top: places on the page, presses, two servers beside each other, a question to the page). Don't write a script for it. When you do need one of your own, open the page with `openHurried` from `scripts/review/hurry.mjs`: its time runs ten times faster, so waiting for things to arrive costs next to nothing, and `inTurns` from `browser.mjs` runs several pages side by side. Only what is about movement, speed, touches or scrolling by the browser needs an ordinary page and ordinary time.
- Layout: after any change to it, run `npm run layout` against a production build (`--page services --lang ru` for a part, `--long` for much longer titles, `--url` for another port), and look at the pictures it leaves in `.layout/`: a script can't judge beauty. It must work at every width, so prefer layouts that adapt to the room they have (`auto-fit`, `cqi`, `fitWords`) to another breakpoint. Known and accepted: the covers of three projects are slightly soft on small phones; with `--long`, titles of five lines and more.
- On the phone: what Chrome can't show (flicks and Back, Safari's gestures and bars, the keyboard) is tried on the owner's iPhone with the `iphone` skill, when they offer it. After a change to `pageReturn.ts`: `scripts/iphone/tries/back.mjs`; to anything that covers the screen, is held on it or changes the page: `scripts/iphone/tries/strip.mjs`.
- `.claude/launch.json` has `brasika-dev` (port 4000) and `brasika-prod` (production build) preview configs.
- Every page is statically prerendered in all three languages with ISR (15 min). `npx next build` shows which routes are static.

## Branches and deployments

- `master` is the live site (Vercel production). Merge `dev` into `master` only when the owner says so.
- `dev` is staging: Vercel builds every merge as a preview. Staging and every other address except the live site ask for the owner's Vercel login. Its contact form can't send: `EMAIL_PASSWORD` is only set for the live site and for work on the Mac.
- GitHub holds the rules for both (ruleset on `master` and `dev`): changes only through a pull request with a green `check`, no force pushes, no deleting, merge commits only. Merged thread branches are deleted on GitHub by themselves; push again to go on with one.
- Threads branch from `dev` (`claude/...`) and merge into `dev`. `vercel.json` keeps `claude/**` from deploying: the free plan allows 100 deployments a day. Vercel reads the file from the pushed branch, so merge `dev` into an older branch before pushing it. Don't use Vercel's Ignored Build Step instead: cancelled builds still count.
- Threads run on the owner's Mac by default, each in its own worktree, and in the cloud only when the owner asks.
- Set up a new worktree first: start from `origin/dev`, run `npm ci`, and copy `.env.local` from the main folder if it isn't there (`.worktreeinclude` asks Claude Code to do that). Without both, http://localhost:4040 can't show the work.
- When a change is finished, run `npm run latest:prod` so http://localhost:4001 is fresh, and leave it running.
- Work from a cloud thread is not on the Mac: push its branch, then check it out in a worktree there to see it on 4040.

## Pull requests

Finished pull requests can be merged into `dev` without asking, once the GitHub checks pass and the Codex review is read and dealt with.

Codex reviews every pull request, usually within two minutes: comments, or a thumbs up on the pull request when it has none. Wait for one of the two before every merge, also when `dev` goes into `master`, and again after pushing a fix. When it answers that its usage limit is reached, don't wait: read the whole change once more yourself and merge (the owner, 25 December 2026). Before merging, read its inline comments and check each one against the code (some are wrong; test instead of guessing). Fix what is useful in the same pull request, and answer every comment: what was done and in which commit, or why not, with the evidence. Short and friendly.

If Codex is out of quota (it says so on the pull request), don't wait for it: merge once the GitHub checks are green.

**A second look for the hard parts** (the owner, 25 December 2026). A pull request that changes the drawings, the gestures or Back also waits for the review thread. Each of these was done two or three times over, because what goes wrong in them passes every check. They are:

- the drawings: `src/drawing/` and the engines that stand on it (`garden/`, `meadow/`, `seasons/`, `planting/`, `craft/`, `landscape/`)
- the gestures: `utils/movement.ts`, the top bar and the phone menu (`navigation/`), the photo viewer (`gallery/`), the filter's movement (`projects/filterMovement.ts`, `cardsGlide.ts`)
- Back and the way into a project: `utils/pageReturn.ts`, `pagePlace.ts`, `photoTravel.ts`, `photoPlace.ts`, `photoSheet.ts`, `pageSheet.ts`, and "The portal" in `GlobalStyles`

When the checks are green, ask for it through the project's coordinator: the pull request, what changed and what to try. The answer comes as a comment on the pull request; deal with it like a comment from Codex. A pull request that only touches their tests or comments doesn't need it.

Every change sets the date in the README and the sections it touches. What changed and why is told in the pull request, not in the README.

## Reviews

A separate thread reviews the whole site from time to time (`docs/review.md`). It reports and doesn't fix. Its findings are numbered (`R2-07`) and listed in `docs/review-log.md`.

- Fixing a finding: change its state in the log to `fixed in #<pull request>` in the same pull request. The next review checks it and closes it.
- Think a finding is wrong? Write `disputed` and why, instead of leaving it open.
- Don't redo what is under "Declined" in the log.

## Gotchas

- Every page exports `generateMetadata` returning `await pageMetadata({ locale, ... })`. Next replaces `openGraph` per page, so partial objects drop tags.
- `jest.mock()` needs relative paths (SWC only rewrites `@/` in imports). Tests render with Latvian messages via `@/utils/test-utils`.

- Contentful MCP connector: `update_content_type` replaces the whole field list (send existing fields too), and `patch_entry` can't add a field that has no value yet (use `update_entry`). Keep `src/types/contentfulTypes.ts` and the README "Content model" table in sync with any model change. Placeholder entries carry the private `placeholder` tag.
- Language: everything a site visitor sees comes from the message catalogues or Contentful (Latvian source); everything for developers (code, comments, logs, the `/design-system` page, Contentful field names and help text) is English. Contentful content is entered in Latvian only.
- What lies over the page (dialogs, drawers, floating buttons) must render through `Portal` from `@/design-system`. `Reveal` animates `transform`, which makes any ancestor a containing block for `position: fixed`.
- Safari on iPhones ends everything `position: fixed`, everything `sticky` that isn't inside `aroundHeld`, and every view transition at its address bar, and fills the strip behind the bar with one colour. The page must go on there: whole screens are `WholeScreen`, what is held is `heldInPlace` inside `aroundHeld`, and what a view transition does has another way on iPhones (`isIos`: `pageSheet.ts`, `cardsGlide.ts`; fetched with `iosPart`, so nobody else pays for it, and until it is there the page simply changes). `architecture.test.ts` holds this.
- `styled(Text)` and `as` work normally (Text is a styled component). When wrapping a plain React component with `styled()`, use `forwardedAs` instead of `as`.
- In server components, styled-components puts `<style>` tags beside the elements: `:first-child`/`:nth-child` match the wrong thing (use a `$prop`), and React's `<ViewTransition>` would name the tag instead of the element (use `PhotoMorph`). Styles of an extended primitive (`styled(Text)`) land in `:where()`, so element rules in `GlobalStyles` must stay in `:where()` too.
- `ClosingCta`/`Horizon` must be the last child of `Page`: it cancels the page's bottom padding to meet the footer.
- Back and Forward must show a page exactly as it was left, from the first frame (`pageReturn.ts` also remembers the place, because the browser scrolls before a page that has to be fetched again is there): no `scroll-behavior: smooth` (use `scrollToTop`), every entrance skips itself when `isReturningVisit()`, content photos go through `Photo`. A page put back after a flick is held until the glide is over (`data-held`), one that Safari takes out of its cache after a whole new page is kept from jumping to its top (`returnFromCache`), and places are kept as what stood there, not only as pixels (`pagePlace.ts`). A new entry in the history for the same page must carry its `visit` (see `Lightbox`). Changing the language counts as the same page (`keepPage`).
- The page reaches behind the camera of a phone held sideways (`viewport-fit=cover`). `layout.gutter` keeps clear of it; anything placed at an edge without it needs `env(safe-area-inset-*)`.
- `GlobalStyles` is not a `createGlobalStyle`: changing the language replaces the root layout, and colours would be undefined for a moment. Keep it flat CSS.
- Under a finger the bar at the top is moved by the browser, not by a script; without one it keeps to the screen and slides by itself (`components/navigation/barMovement.ts` explains how). Try a change to it with both. Don't give it a `transform` of its own or put it in anything that clips or scrolls. A script that walks the page up over many frames says so with `beginWalk` and `endWalk` (`src/utils/pageWalk.ts`), or the bar takes it for a visitor who turned round. Move the focus from code with `moveFocus` (`src/utils`), or iPhones draw a focus ring after a tap.
- `header` and `menu` are view transition names of the header and the phone menu (rules in `GlobalStyles`); don't reuse them.
- `PhotoMorph` names (`project-<slug>`) may appear once per page. The way into a project and back is in `src/utils/photoTravel.ts` and `GlobalStyles` ("The portal"). React hides everything around a shared photo in a view transition unless `<html>` has a `view-transition-name` of its own in its `style`; without that the page around the photo is cut in one frame.
- Photos on the way to something else are `isSoft` (the `mist` mixin); everything on a project's own page is clear, also the card of the next project (`isClear`).
- Design-system primitives take plain props (`gap`, `variant`, `size`) and filter them from the DOM (`components/styleProps.ts`). Your own styled components use `$transient` props.
- Fonts are our own files, not `next/font`. The small ones hold only the letters the site is written in; a new character in the messages may need adding to them (`fonts.test.ts` tells; how to cut them is in `fonts.ts`). Browsers keep them for a year: changed files go in a new folder (`public/fonts/v2`). Before changing a typeface, look at Ā Ē Ī Ū Ģ Ķ and Cyrillic at a large size (`/design-system`, Typography): several Google serifs draw Latvian macrons wrong.
- No `Intl` formatting or plural messages in client components that every visitor loads: the first use costs a slow phone about 45 ms. Write the text on the server and pass it down (`shownLabels` in `ProjectFilter`).
- A page change animates only if the page keeps its layout width, so nothing may overflow sideways, also at 320px and in Russian.
- Inside an SVG `<symbol>` colours go in `style`: rules that depend on what is around the symbol don't reach the copies `<use>` makes.
- TypeScript 7 is installed side by side with the TS 6 API (`typescript` → `@typescript/typescript6`) because typescript-eslint needs it.
