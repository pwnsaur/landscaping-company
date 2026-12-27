# brasika site

Living technical documentation for the Brasika web app.  
Last updated: 2026-12-27  
Status: not launched yet. The live address is hidden from search engines until what is under [Before launch](#before-launch) is done.

## How it works

The whole app in one picture: how pages are built, what happens when someone visits or writes, and where to change what. The sections below have the details.

![How the Brasika site works: Contentful content is fetched, translated and put together into finished pages in Vercel's cache; a visit picks the language and gets a finished page; the contact form goes through an API route to the owner's inbox](docs/how-it-works.svg)

## Purpose

This project is a content-driven marketing website for a landscaping company.
It is optimized for:

- fast page loads
- static-first rendering
- simple content updates via Contentful
- predictable styling with shared UI primitives and theme tokens

### The feel: alive, like a garden

The site should feel a little alive, as if it were a garden itself. This is a conscious aim, as important as speed: plants grow in and sway, a tree lives through the year, leaves appear where something goes well, a pressed photo grows into its page, and a flower comes up where the meadow is touched. Each new feature is a chance to add to it.

It stays understated and elegant. Something belongs if it is what a garden would do, if it answers the visitor or the season, and if the page would still be calm with it. It never shouts, blocks, delays or repeats for attention, and it is left out for visitors who prefer reduced motion. The working rules are in `src/design-system/README.md` ("Alive, not animated").

## Stack

- Next.js 16.5 (App Router, Turbopack)
- React 19.3
- TypeScript 7 (native compiler) via the side-by-side setup Next.js documents: `@typescript/native` is `typescript@7` and provides `tsc` (also used by `next build`); the `typescript` package is aliased to `@typescript/typescript6` so typescript-eslint still has the TS 6 compiler API (`tsc6` runs TS 6). Drop the alias once typescript-eslint supports TS 7 natively
- styled-components 6
- Contentful delivery API
- next-intl 4 (Latvian, English, Russian); CMS content translations stored in the repo, DeepL API for anything not stored yet
- Nodemailer 10 + reCAPTCHA v3 for contact form delivery
- Jest + Testing Library

## Runtime and toolchain

- Node: `26.x` LTS (also pinned via Volta to `26.15.0`)
- Package manager: `npm` (npm 11.21+ blocks install scripts unless allowed; `@parcel/watcher` is denied since a prebuilt binary is used)

## Scripts

- `npm run dev` - local dev server on port `4000`; shows the folder it was started in
- `npm run latest` - http://localhost:4040 always shows the latest work: of all the project's folders (git worktrees, one per Claude thread) the one with the newest edit or commit. Uses that folder's dev server or starts one, and looks again on every page load. `npm run latest -- --install` starts it at every login on a Mac, `-- --uninstall` takes that back (`scripts/latest.mjs`)
- `npm run build` - production build. The first one in a new worktree, like its first dev server, borrows what another worktree has already compiled (`turbopackSeedCacheFromWorktree` in `next.config.mjs`)
- `npm run latest:prod` - the same folder as a production build on http://localhost:4001, for how it really feels. Takes the place of the build that was there; later edits need another run
- `npm run start` - build + start production server on port `4001`
- `npm run warm` - asks the live site for every photo in every size, so none has to be made while a visitor waits. Run it after a deploy that adds photos or changes their sizes, from the country the visitors are in (`-- http://localhost:4001` for a local build)
- `npm run analyze` - interactive bundle analyzer (Turbopack)
- `npm run translations` - compares Contentful with the stored English/Russian translations (`--missing`, `--merge <file>`, `--prune`; see Languages)
- `npm run lint` - ESLint, in under a second: it only looks at files that changed since the last time. It can miss a promise nobody waits for when the function became async in another file; `npm run check` always looks at everything
- `npm run lint:fix` - ESLint with autofix
- `npm run look -- /about --width 390,1280` - pictures of any pages, widths and places on one sheet in a few seconds, with what the console said (more at the top of `scripts/look.mjs`)
- `npm run layout` - opens every page in Chrome in all three languages at every width from 320 to 2560 px, zoomed in and in low windows, and looks for layout problems: arrows and short words alone on a line, split or cut words, overlaps, sideways scrolling, soft photos. Run `npm run latest:prod` first; pictures of what it finds are in `.layout/`. `-- --long` tries much longer titles, `-- --page services --lang ru` only some pages (`scripts/layout.mjs`)
- `npm run iphone` - the site on a real iPhone over the cable, with real touches in Safari: scripts tap, flick, swipe and type, read the page and take pictures (`scripts/iphone/`, needs Xcode and the phone's owner). `-- --page` does without the cable and the finger, on any phone. How to use it: `.claude/skills/iphone/SKILL.md`
- `npm run check` - generate Next types (`next typegen`, needed on a clean checkout/CI) + type-check + lint + tests (run before committing). A commit runs the tests too, unless they have already passed on exactly these files (`scripts/passed.mjs`)
- `npm run evals` - lets the real Claude Code do small tasks in throwaway copies of the repository and scores whether agents still trip where they used to (see [`evals/README.md`](evals/README.md); it uses the Claude subscription of the Mac)
- `npm run test` - Jest test run
- `npm run watch` - Jest watch mode
- `npm run test:coverage` - Jest coverage

## App architecture

### Route map

App Router pages live in `src/app/[locale]/`. Latvian has no prefix (`/projects`), English and Russian do (`/en/projects`, `/ru/projects`):

- `/` - home (drawn meadow hero, how the work goes as a garden that is planned and built while you scroll, services, featured projects, closing call to action)
- every page opens calmly, with a title that arrives in one soft wave, word by word
- `/services` - services as chapters beside a stem that grows as you scroll, each with two finished projects
- `/services/[slug]` - a quiet drawing of the job beside the title, description, two finished projects, the other services with a small photo each, and a link to all of them
- `/projects` - a walk past all projects, with a category filter
- `/projects/[slug]` - cover that opens to the full screen width as the page scrolls (and opens in the photo viewer, like every photo there), the story, gallery, client quote, the next project
- `/about` - a drawn garden in the making, how we work, the jobs of each season beside a tree that lives through the year
- `/contacts` - phone and e-mail in large type, a form with a plant that grows as it is filled in and flowers once the message is sent, what happens next
- `nowhere` + `not-found.tsx` - the 404 in each language, inside the normal layout, with a meadow the visitor can plant. Made once and stored like every page: rules in `src/i18n/localeRules.mjs` send every address that doesn't exist there, also ones that look like files (`/kontakti.html`). It arrives as finished HTML with the status 404 (`Missing.tsx`), so it can be read before the scripts are there and without them
- `error.tsx` - what stands between the header and the footer when a page breaks while it is drawn

API routes:

- `/api/send-mail` - checks for robots and sends contact form mail
- `/api/revalidate` - secure on-demand revalidation endpoint
- `/api/health` - says whether signing in to the mailbox, the spam check and Contentful work (200, or 503 with `false` beside what is broken); sends nothing, and signs in once a minute at most

### Rendering strategy (current)

Static-first:

- every page is statically generated at build time in all three languages; dynamic route variants (`[slug]`) are prebuilt using `generateStaticParams`
- translations come from the repo, so a build calls DeepL only for text that isn't stored yet (and only with a key)
- content pages use ISR (`revalidate = 900`): a page older than 15 minutes is shown once more, at once, and made again behind it, from content that is itself at most 15 minutes old. Without the webhook a new text is therefore on every page after 30 minutes at most, from the second opening on

Practical implication:

- best TTFB and predictable UX
- content remains mostly static between deploys
- with the webhook a publish is there within seconds (see Revalidation flow)

## Data layer

### Contentful integration

Core files:

- `src/lib/contentfulClient.ts` - singleton Contentful client with env validation
- `src/lib/contentfulData.ts` - fetch helpers for projects, services, testimonials, site settings and slug lookups; each takes a `locale` and returns translated copies for `en`/`ru`. All pages share one copy of the content, kept with `unstable_cache` for 15 minutes under the tag `content`: lists hold only what cards show, a project's text and photos are kept by its slug. Each build begins a store of its own, because Vercel carries the old one over. (`use cache` would be Next's newer way, but without Cache Components it keeps things in the memory of one server only)
- `next.config.mjs` (`BUILD_STARTED`) - the name of that store
- `src/lib/projects.ts` - pure helpers: category slugs and filter options, the next project, service ↔ project and testimonial ↔ project lookups
- `src/lib/siteSettings.ts` - contact details as plain data (`SiteSettings`), `tel:` hrefs, map links
- `src/types/contentfulTypes.ts` - TypeScript mirror of the content model (keep in sync)
- `src/lib/contentfulAsset.ts` - media/asset normalization helpers

If a Contentful request fails in production, the error is passed on: Next.js keeps serving the last good version of the page and tries again later, rather than caching an empty one. When only the refresh of the shared copy fails, pages are made from the old copy. While the site runs, a question to Contentful is given up after 8 seconds and asked once more; a build is more patient. In development and tests the page renders without the content; the error is logged either way.

### Content model

Space `d0htnyx1pfqm`, environment `master`, one locale (`en-US`; the copy itself is Latvian). Claude can edit it through the Contentful MCP connector. The site only reads published entries.

| Type | Fields | Used for |
|---|---|---|
| `project` | `title`, `slug`, `content` (rich text), `excerpt`, `coverImage`, `date`, `images` (≤10), `category`, `services` (links to `service`, ≤6) | Listing with category filter, detail page with facts, gallery, quote, next project |
| `service` | `title`, `slug`, `description` (rich text), `excerpt`, `coverImage`, `order` | Listing (sorted by `order`, then title) and detail page; the detail page lists projects that link to it |
| `testimonial` | `quote` (20–420 chars), `author`, `context`, `project` (optional link) | The page of the linked project. Without a project it isn't shown |
| `siteSettings` | `title`, `phone`, `email`, `address`, `serviceArea`, `hours`, `facebook`, `instagram`, `aboutImage` | One entry. Contact details in the footer, contacts page, mobile menu and business JSON-LD; `facebook` and `instagram` are no longer used (the company has no social media); `aboutImage` is no longer shown (the About page has a drawn scene). Empty fields are hidden |

- `project.category` is a dropdown: `Privātie dārzi`, `Terases un atpūtas zonas`, `Segumi un celiņi`, `Apstādījumi`, `Uzņēmumu teritorijas`, `Publiskās teritorijas`. The same list (in display order) is `PROJECT_CATEGORIES` in `contentfulTypes.ts`; change both together.
- Slugs are validated as lowercase ASCII with hyphens (`gimenes-darzs-adazos`).
- The alt text of a project's photos, the large one included, comes from the asset's Contentful description, or falls back to "{project title}, foto N no M". The link preview uses the description of the cover, or else the title. Photos inside links are silent (`alt=''`): the link already says the title. A description is also shown as a caption in the photo viewer.
- All current content is realistic placeholder copy (fictional projects and clients over stock photos), tagged `placeholder` in Contentful (private tag; filter by it in the entry list). Replace and untag before launch. In `siteSettings` the phone, address and hours are the owner's own (24 December 2026); the e-mail is not confirmed yet.
- The placeholder photos come from Unsplash (its licence allows commercial use without credit); the photo's Unsplash id is in the asset title. 83 photos, none used twice, no recognisable faces or logos. They are 2560 px wide. Frames crop to the middle of a photo, and phones show covers in portrait, so keep the subject near the middle.
- Content-model changes through the MCP connector: `update_content_type` replaces the whole field list, so always send every existing field too. `patch_entry` can't add a field that has no value yet; use `update_entry` for that.

### Revalidation flow

`/api/revalidate` (Contentful webhook target):

- queries ask for 1000 entries at a time until they have all: Contentful returns 100 by default and leaves out the rest without a word
- any content change marks the content and every page as old (`revalidateTag('content', 'max')`), because entries are cross-linked and contact details appear on every page. Nothing is dropped, so nobody waits, also when Contentful is slow
- the main pages are then opened in every language: they have the new text after about a second. Any other page still shows the old text the first time it is opened and the new one from the next opening on (reload once)
- Contentful may give the old text for some seconds after it called, so everything is marked once more 10 seconds later. If that happened, the new text is there from the second opening after that
- `{ "path": "/projects" }` in the body drops just that page (Latvian without a language, `/en/projects` for English), and the next visitor waits while it is made
- it first checks that Contentful answers and returns 503 if not: pages made then would get the old text and count as new, and a dropped one could not be made

Auth:

- the secret comes in the `x-revalidate-secret` header, and only there: addresses are kept in logs. In Contentful: Settings > Webhooks > the webhook > Headers > Add secret header

## Languages (i18n)

Latvian is the source language. English and Russian come from two places:

| What | Where | How it is translated |
|---|---|---|
| Interface text (navigation, headings, buttons, form messages, page metadata) | `src/i18n/messages/{lv,en,ru}.json` | Written by hand: whoever adds a Latvian string adds the English and Russian one in the same change. A test fails if a key or placeholder is missing in any language. |
| Contentful content (projects, services, client quotes, service area, opening hours, photo descriptions) | Contentful, Latvian only | Stored translations in `src/i18n/content-translations.json` (reviewed, written by Claude); anything not stored yet (new or edited content) is machine-translated by DeepL and cached |

Pieces:

- `src/i18n/routing.ts` - locales, URL prefix rule (`as-needed`), `LOCALE_TAGS` (BCP 47 / Open Graph codes) and `localizedPath()`
- `src/i18n/navigation.ts` - locale-aware `Link`, `useRouter`, `usePathname`, `redirect`. ESLint forbids `next/link` and the `next/navigation` hooks elsewhere; `ButtonLink`/`TextLink` already use this `Link`
- `src/i18n/request.ts` - loads the message catalogue for the request's locale (`next/root-params`)
- `src/i18n/localeRules.mjs` - redirects and rewrites (used by `next.config.mjs`) that lead `/…` to the Latvian pages and `/en/…`, `/ru/…` to theirs. Plain configuration instead of middleware: the CDN applies it, so no code runs before a page is sent. The browser's `Accept-Language` is ignored, so a first visit to `/` is always Latvian; the `NEXT_LOCALE` cookie (set only when someone picks a language in the switcher, not when they follow a link to an `/en` or `/ru` page) is what redirects addresses without a prefix to `/en` or `/ru` later. Moving around inside the site always follows the language in the link
- `src/components/navigation/LanguageSwitcher.tsx` - "LV EN RU" in the header (top right on every screen size); keeps what the visitor was looking at where it is, also when the letters of the other language arrive later, keeps the project filter, remembers the choice, and fetches the other language's page and letters as soon as the pointer reaches it. The line under the code sets off at once and goes on in the page that replaces this one
- `src/i18n/typeset.ts` - typographic fixes applied to all messages and Contentful text on the way out: a dash between words is a short `-` and never starts a line, Russian one-letter words stay with the next word
- `src/i18n/content-translations.json` - English and Russian for every Contentful text, keyed by the exact Latvian text (one field, or one rich-text paragraph, heading or list item). Always wins over DeepL; edit an entry to fix a translation. Because keys are the Latvian text, editing a text in Contentful never shows a stale translation: the new text is simply missing until added
- `src/lib/translation/units.ts` - which fields are translated and how they split into units; shared with the script, so it has no runtime imports (Node runs it directly)
- `src/lib/translation/deepl.ts` - stored translation → DeepL → Latvian. DeepL: batches of 50, `source_lang: LV`, British English, formal Russian, "Brasika" protected from translation, results cached with `unstable_cache` (tag `translations`, no expiry). If DeepL is unconfigured, unreachable or out of quota, visitors see the Latvian text and nothing is cached
- `src/lib/translation/localizeContent.ts` - applies translations to copies of the entries. Rich text keeps bold/italic/links (formatted runs travel as `<t0>…</t0>` markers)
- `scripts/translations.mjs` (`npm run translations`) - fetches published content and reports what has no stored translation
- `src/lib/categories.ts` - project categories come from the message catalogue, not DeepL, so the filter reads the same everywhere
- SEO: each page has `hreflang` alternates for all three languages plus `x-default`, `<html lang>`, Open Graph locale, and the sitemap lists every page in every language
- The contact form sends the visitor's language with the request; the email to the owner stays in Latvian and states which language the visitor used

Keeping content translated after editing Contentful:

1. `npm run translations` - says how many texts are missing
2. `npm run translations -- --missing > missing.json` - the missing texts with empty `en`/`ru`
3. Fill them in (Claude does this), then `npm run translations -- --merge missing.json`. Formatting markers must match the source; the merge refuses anything else
4. `npm run translations -- --prune` drops translations of text that no longer exists

Until then, DeepL covers the gap if `DEEPL_API_KEY` is set (API Free: 500,000 characters a month; all content is about 12,000 characters per language), otherwise those texts show in Latvian.

## Contact flow

Client:

- `src/components/contacts/ContactsContent.tsx` (rendered on the server; only the form is a client component)
- `src/components/contactForm/*`
- a half-written message is kept in memory (`useContactForm.ts`) while the visitor looks at other pages or changes the language; a reload forgets it, nothing is stored
- "Get in touch" on a project or service page leads to `/contacts?par=<slug>` (`src/lib/contactTopic.ts`): the form says what the message is about, the visitor can take it off, and the email gets a "Par: …" line
- all four fields are required (the owner's decision) and say so with an asterisk. Their names stand inside them and move under the line once something is written: no labels above, no examples. A phone number from any country passes, with 7 to 15 digits
- an empty required field is an error only when the form is sent, not when the visitor passes through it
- asks Google (reCAPTCHA v3) whether a person is writing. Its script (~850 KB) is fetched when the visitor first touches the form (`src/utils/recaptcha.ts`), the floating badge is hidden and the notice Google asks for stands under the form. When Google is blocked, broken or silent for five seconds, the message goes without its word
- until its scripts are there the form can't be sent; if they never come, a line above the button says so and points to the phone. What was typed before they came is kept
- a long message is never cut: from 200 characters before the limit (4000) a counter shows, and too long a text is told in words
- form submission is handled by `src/utils/submitEmail.ts` (plain async function, not a hook)
- form now has shared client/server validation, inline field errors, submission timeout handling, and anti-spam honeypot + fill-time checks

Server:

- `src/app/api/send-mail/route.ts`; the mailbox itself is in `src/lib/mail.ts`, the words of the email in `src/lib/contactEmail.ts`
- validates/sanitizes payload server-side before mail send; paragraphs in the message are kept, single-line fields can't carry line breaks into mail headers
- turned away as robots: requests from other sites, a field people never see (with a name no form filler knows), a form filled in within a second, more than 5 messages an hour from one connection or 20 from all together (`src/lib/rateLimit.ts`), and scripts that write to the route directly without Google's word. The time is measured in the browser (`fillTimeMs`), so a wrong clock or a tab left open for hours never blocks a real person
- Google's score (`src/lib/robotCheck.ts`) never turns anyone away, because it is a guess: a private window, a VPN or a strict browser is enough for a low one. From 0.5 up the message arrives as usual. Below, or when Google couldn't be asked, it arrives with "Pārbaudīt:" at the start of the subject and the reason under the text. These are counted apart, three an hour from one connection and twelve from all together, so that robots can't crowd people out. In Gmail a filter on that word can gather them
- sends mail via Nodemailer with safe sender/reply-to handling
- responds with a `status` code (`sent`, `invalid_fields`, `unavailable`...) and per-field error codes; the form shows them in the visitor's language: errors above the button, and a thank-you (`FormSent.tsx`) in place of the form once the message is sent. Mail configuration problems are logged on the server, never shown to visitors

## Styling system

All visual decisions live in `src/design-system/` — see [src/design-system/README.md](src/design-system/README.md) for tokens, typography roles, components and rules. Live reference in dev: `http://localhost:4000/design-system`.

- tokens (`tokens.ts`) are emitted as CSS custom properties and consumed through typed references (`color.text.muted` → `var(--color-text-muted)`); no ThemeProvider
- themes re-point colour variables for a subtree: `theme.inverse` makes `Band` sections and the footer dark, and every component inside adapts (no "on dark" variants)
- translucent colours are `color-mix()` of palette colours; shadows are layered from one shade colour
- one `<Text variant>` component for all typography (12 roles, each with its own fluid size and reading measure), `ButtonLink`/`Button`/`TextLink`, `Icon` + `IconButton` (one SVG icon set), layout primitives (`Page`, `Container`, `Stack`, `Inline`, `Grid`, `Split`), `Surface`, `MediaFrame`, `Field*`, `Reveal`, `Portal`
- primitives take plain props (`<Stack gap='close'>`, `<ButtonLink variant='secondary'>`); feature styled components keep `$transient` props
- type and page rhythm are fluid via `fluid(min, max)` (rem + vw, interpolated 360 → 1280px, zoom-safe); four breakpoints (`sm` 640, `md` 768, `lg` 1024, `xl` 1280) written as non-overlapping range queries
- hover styles apply only on hover-capable devices (`hover` mixin); on touch screens the line under a title that opens a page, which a pointer draws by passing over, is there by itself (`titleLine` mixin) and in short lists draws itself when the visitor comes to it (`page/Unfolding.tsx`); one global `:focus-visible` ring follows the theme
- ESLint (`no-restricted-syntax` in `eslint.config.mjs`) rejects raw colours, font sizes/families, spacing, z-indexes and durations outside `src/design-system`
- brand: `src/components/brand/Logo.tsx` is the wordmark (live text in the display serif, with a clay leaf leaning left as the dot of the "i"; follows themes). The favicon `src/app/icon.svg` is the same "i" and leaf on a pine tile; `npm run icons` regenerates `src/app/apple-icon.png` and `public/favicon.ico` from it
- shared page parts live in `src/components/page/` (`PageIntro`, `Prose`, `Band`, `Mosaic`, `PhotoMorph`, `AlsoLinks`, `EmptyState`, `ClosingCta`); pages compose them directly, there are no page templates
- agent/contributor guide: `AGENTS.md` (imported by `CLAUDE.md`)

## Performance

Measured on a production build (headless Chrome; "phone" is slow 4G with the processor slowed 4×). Before → after the December 2026 round:

| | Phone | Desktop |
|---|---|---|
| Largest picture or text on screen, `/projects` | 3.4 → 2.0 s | 0.32 → 0.35 s |
| The same, a project page | 3.5 → 2.5 s | 0.69 → 0.58 s |
| The same, `/services` | 1.3 → 0.8 s | 0.19 → 0.18 s |
| The same, `/about` | 1.2 → 1.0 s | |
| Layout shift, worst page | 0.02 (see fonts below) | 0.008 → under 0.001 |
| Fonts, a Latvian page | 112 → 37 KB | the same |
| From press to the next page (already fetched) | 0.12–0.18 s | 0.04–0.07 s |

On the live site, against the previous version (23 December 2026, two runs each): the same pictures on a phone appear 0.4–1.7 s sooner (`/projects` 4.6 → 2.9 s, a project page 3.4 → 2.6 s, `/services` 2.3 → 1.5 s). The first text comes about 0.05–0.1 s sooner on a desktop and about 0.05 s later on a phone, where previews and fonts now share the start of the connection.

What makes it so:

- every page is prerendered static (ISR 15 min), so HTML is served from cache, and nothing runs in front of it (no middleware, see Languages)
- fonts: two self-hosted typefaces, each cut down to the letters the site is written in (`src/design-system/fonts.ts`, files in `public/fonts/`), preloaded per language. The full files are fetched only for a rare character. Until they arrive, stand-ins from the device in the same size. On a first visit over a slow connection a line can still break elsewhere when the fonts come: across all page openings, three languages and five phone widths, 1 % of titles and 4 % of leads change height by a line. Other sizes of the stand-ins (`scale` in `fonts.ts`) do worse
- `experimental.inlineCss` inlines CSS into the HTML (no render-blocking stylesheet request)
- photo previews: every cover travels inside the page as an 80-byte blurred picture (`src/lib/photoPreviews.ts`), so a frame is never empty; the photo comes into focus when it arrives. A photo that was already on screen in another size stands in for itself instead (`src/utils/shownPhotos.ts`)
- when the line drops, what was lost is asked for again as soon as it is back or after pauses that grow, for about two minutes, never in a hidden tab (`src/utils/askAgain.ts`): photos, also in the viewer (`photoAgain.ts`; a photo's preview stays without the browser's mark for a broken picture), the code of the drawings and what only iPhones fetch
- a script the page came with that was lost on the way is asked for again, for about a minute and a quarter (`components/ScriptsAgain.tsx`, a few lines in the head of every page); without it the page would stay without an answer until it is loaded again
- only the first photo of a page is preloaded at high priority; phones with three pixels per point get files for two, which look the same at less than half the size
- photos come in five widths (`deviceSizes`) that all pages share, so they are found ready in the CDN. `npm run warm` makes them all at once
- `components/SiteWarmup.tsx`: once a page has loaded and the browser is idle, it fetches the other pages and the photos they show first (first 5 projects, first 2 services). One page and one photo at a time, and only while nothing else is arriving, so it never holds up the links in view or the page a visitor has just pressed; nothing is fetched on data-saver / 2G-3G connections
- hovering, focusing or touching a card downloads and decodes its detail-page cover, so it is on screen within a frame of the click
- every image slot uses a shared preset from `src/lib/imagePresets.ts` (`sizes` + `quality`); warm-up and components must use the same preset so the warmed request is byte-identical and served from cache
- messages are compiled during the build (next-intl `precompile`), so the browser gets no message parser, and every page sends only the texts its client components read (`src/i18n/Texts.tsx`): 3–4 KB less per page
- after a publish in Contentful no visitor waits for a page to be made again: the old one is shown until the new one is there, and the webhook opens the main pages itself
- `npm run weigh` builds the site, weighs every kind of page as it is sent and fails when one is over its limit (55 KB for a page, 208 KB for its script). GitHub does the same before every merge. 26 December 2026: 28–48 KB and 194–206 KB. Comments in styles are left out of the build (`scripts/withoutNotes.mjs`), otherwise every visitor would download them. The forest edges used to be a sixth of the home page; written as steps from point to point instead of places, the same drawing takes 10 KB less (`treeline.ts`)
- weighed and left alone: styles finished during the build instead of styled-components. It takes about 30 ms of a slow phone's time in all, and the styles it repeats in the HTML compress to almost nothing, so a rewrite of 73 files would not be felt
- measured and left alone: the pages and photos fetched ahead (on a slow connection a page's photos are there in 15 to 60 ms instead of 470 to 710), the drawings (no work at all off screen) and memory (flat after 40 fast page changes)
- little to do at start-up: forest edges are taken from the server's HTML instead of being drawn again (`useIsFromServer`), counts such as "3 projekti" are written on the server (loading the browser's plural rules took 45 ms on a slow phone)
- `.claude/launch.json` has a `brasika-prod` preview config for measuring the production build

## SEO

- every page builds its metadata with `await pageMetadata({ locale, ... })` (`src/lib/site.ts`): title, description, canonical URL, `hreflang` alternates, Open Graph (with locale) and Twitter tags
- project/service pages use `generateMetadata` with the entry's title/excerpt; their link preview is the cover image cropped to 1200×630 by Contentful's image API
- default preview image: `public/og-image.jpg` (the home page scene with the logo, 1200×630; a screenshot, so retake it if the scene changes)
- `app/sitemap.ts` (static routes + all projects/services in all three languages with alternates, ISR 15 min) and `app/robots.ts` (blocks `/api/` and `/design-system`)
- JSON-LD (`src/lib/structuredData.ts`): the business on every page, `CreativeWork`/`Service` + `BreadcrumbList` on detail pages

- until the site runs on its own domain (`isLaunched()`: not localhost, not `*.vercel.app`), every page carries `noindex` and robots.txt lists no sitemap, so placeholder content stays out of search engines. Adding the real domain in Vercel turns indexing on with the next deploy

## Accessibility

- axe-core (WCAG 2.2 AA + best practices) reports no violations on the home, listing, project, about and contact pages; `color.text.subtle` is the lightest text tone that passes
- the header scrolls away with the page and is there again when keyboard focus enters it, without the page moving
- focus moved from code (`src/utils/moveFocus.ts`) shows its ring only to somebody on a keyboard; Safari would draw it after a tap as well
- rich-text headings are renumbered to follow the page title (`components/page/RichText.tsx`)
- skip link ("Pāriet uz saturu" / "Skip to content" / "Перейти к содержанию") targets `<main id="main">` (set by the `Page` primitive)
- the language switcher is a labelled group; each option has `lang`, `hreflang` and its full name as the accessible name
- photo viewer and mobile menu trap focus (`useFocusTrap`) and close on Escape; the viewer returns focus to the thumbnail of the photo shown last, announces "Foto 3 no 8" on change, and exposes only the current photo
- the photos of a project are buttons, the cover too; the viewer works with keyboard (←/→, Esc), mouse, touch and trackpad, and the browser Back button closes it

## Monitoring and CI

- Vercel Web Analytics and Speed Insights (cookieless) are mounted in the root layout; enable both in the Vercel project dashboard
- GitHub Actions (`.github/workflows/check.yml`) runs `npm run check` on pushes to `dev`/`master` and on pull requests, then builds and weighs the pages (`npm run weigh`) and walks through them in Chrome (`npm run walk`). The build uses the repository secrets `CONTENTFUL_SPACE_ID` and `CONTENTFUL_ACCESS_TOKEN` (set on 25 December 2026); without them, as in pull requests from forks and Dependabot, these steps are left out and say so
- `.github/workflows/watch.yml` looks at the live site every morning: the main pages, and `/api/health` for the contact form and Contentful. GitHub e-mails the owner when it fails. It runs from `master` only; to run it now: Actions > Watch > Run workflow. Vercel's free plan keeps logs for one hour, so without it a broken form would go unnoticed
- GitHub warns about leaked keys (and refuses to take them in a push) and about packages with known security holes

## Reviews

A standing review thread looks over the whole site from time to time: code, bugs, security, speed, accessibility, search and sharing, every page and flow at every width, the three languages, the content in Contentful, how clear it is to somebody new, and how it feels. It runs on a different model from the development threads, reports, and doesn't fix.

- [`docs/review.md`](docs/review.md) - the rules: when a review runs, what it checks and how, how findings are ranked and reported
- [`docs/review-log.md`](docs/review-log.md) - every review with the commit it covered, and every finding with its state. A pull request that fixes a finding changes its line there
- `scripts/review/` - the scripts a review measures with: search and sharing, console and network, speed, axe-core, contrast from pixels, the walks through the site, unusual conditions, pictures, what a page does while it is open (frames, layout questions, canvases and their memory, leaks), the sign every link, button and field carries and whether it answers a finger, and two builds compared pixel by pixel (`drawings.mjs`: every canvas at 156 moments, and whole pages). Each says at its top how to run it; none of them sends mail

## How agents do here

[`evals/`](evals/README.md) holds what kept going wrong when Claude Code worked on this project, as small tasks with checks: the shell on the Mac, the phone, and the rules for pull requests and texts. After a change to `AGENTS.md`, a skill or a script that agents use, run it and see whether they do better. It says how to run and change it, what was counted, and the scores so far.

## Key implementation patterns

- App shell composition: `layout.tsx -> Providers -> AppShell -> Layout`
- Styled-components SSR: `src/lib/StyledComponentsRegistry.tsx`
- Defensive content rendering: null-safe fetch, and the 404 (`<Missing />`) for slugs that don't exist
- Shared card/template abstractions for listings/details to reduce duplication
- Meadow (`src/components/meadow/`): the drawn plants in the home hero and above the footer on every page. `Meadow` is a canvas; its drawing code (about 5 KB) loads when the canvas first comes on screen and runs only while it is visible. `scenes.ts` describes each scene (plant mix, heights along the width, colours, soil), `plants.ts` draws the plants (stems are quadratic Béziers, so wind, growth and the pointer brushing past are arithmetic), `sprites.ts` paints flower heads once and stamps them. Layout is seeded, so the meadow is the same on every visit. With reduced motion it is drawn once, fully grown
- Landscapes (`src/components/landscape/`): `Landscape` is the morning in the home hero, `Horizon` the evening that closes every page (and fills the 404 page). Sky, sun, hills and forest edges are CSS and SVG in the page's HTML (`treeline.ts` draws the forests, `TreelinePath` keeps the browser from drawing them again), so they show before any script runs. The headline scales with the screen height, and `layout.heroMeadow` keeps the plants clear of the text in every language
- Back and Forward (`src/utils/pageReturn.ts`): a page that is put back stands where it was left from its first frame, and nothing on it plays its entrance again. What the visitor made of it (planted flowers, opened leaves) begins anew on every visit (`onNewVisit`); only the evening goes on from page to page. The browser's own scroll restoration does the positioning (so no `scroll-behavior: smooth`; the site scrolls smoothly only through `scrollToTop`), `isReturningVisit()` tells entrances and drawings to show their end state, transitions are off for a moment (`:root[data-restoring]`), and the project filter is applied before the first paint. A page left while it was still gliding from a flick would pass the glide on to the page put back (browsers don't end it), so that page is held in place until the glide is over (`:root[data-held]`). When a whole new page was opened in between (a link that leaves the site, or any page from a tab that is older than the last build), the browser takes the one before out of its cache, and Safari on iPhones may put it at its top: it is watched for a moment and kept where it was left. Places are remembered as pixels and as what stood there (`src/utils/pagePlace.ts`): when the page is laid out anew meanwhile (a turned phone, a resized window), it opens at the same thing instead of the same pixel. Changing the language works the same way: what the visitor was looking at stays in place and only the words change
- Global styles are one `<style href precedence>` that React keeps in the head: changing the language replaces the whole root layout, and `createGlobalStyle` would leave the page without colours for a moment
- Branch (`landscape/Branch.tsx`, `growBranch.ts`), hidden since 23 December 2026 and only shown on `/design-system`; how to bring it back is written in the file: a drawn branch over the top of every inner page, dressed for the current month: blossom in spring, leaves in summer, gold in autumn, snow on rowan berries in winter. Grown from a seed, part of the page's HTML. It belongs to the layout: it unfolds once per visit, stays from page to page and stirs a little when the page changes or the pointer brushes past (at most every 6 seconds); then it lets go of a little snow, a few petals or a leaf (`BranchFall.tsx`). All four are on `/design-system`
- Words (`page/Words.tsx`, `page/Arrival.tsx`): titles arrive word by word, each setting off while the one before is still under way (`arrive`, `easing.settle`); statements light up word by word while they are scrolled through. Plain text to screen readers and search engines
- Photos (`page/Photo.tsx`): the one wrapper around `next/image` for content photos. Until its file arrives a photo shows the file it was last seen in, or else its blurred preview; on a page put back it is there in the first frame. Those the visitor had not come to yet still wait: Back fetches nothing new, however long the list is
- Seasons (`src/components/seasons/`): one seeded tree on the About page that stays in view, has no frame (hills, grass and sky fade into the page), sways in the site's wind and lives through the year (blossom, leaves, autumn, snow) while the jobs of each season scroll past, each with a sentence on how or why we do it. Where the page is in the year: `src/lib/year.ts`. The tree follows with a little delay, so a quick scroll doesn't make it flicker; with reduced motion it changes from season to season without moving. The foliage is painted onto a few sheets no larger than the crown, and only the seasons in view are kept (`crown.ts`): 25 MB on a laptop instead of 98
- Planting (`src/components/planting/`): the drawn scene at the top of the About page: a young tree just planted, a bed of perennials, tools at rest, and a robin that comes to sit on the spade and leaves when somebody gets too near (`robin.ts`). `things.ts` and `sapling.ts` draw what is there, `engine.ts` says where it stands
- Craft (`src/components/craft/`): the drawing beside the title of every service page, in fine ink and watercolour (`ink.ts`). Each begins with an ordinary place as we find it, fully drawn, and turns it into what we make of it: a house on an empty plot gets a garden, first in pencil, then real from one side (design); a muddy way to that house becomes stepping stones and the light comes on (hard landscaping); a bare strip by an old fence is planted and flowers (planting); patchy ground is sown and becomes grass with dew, where now and then a drop lets go (lawn); an overgrown, dry branch is cut and blossoms (maintenance). At `done` 0 a scene always shows the place before, never an empty page. The line they stand on comes in from the side of the words. It happens once, without a frame: it begins after 0.7 seconds, the place has clearly changed after about six, and only fine things (dew, lights, the last flower) come later; then only the site's wind moves them. The next thing always begins while the last one settles, so nothing waits. How far each drawing reaches: `REACH` in `crafts.ts`. A new service needs a line there; without one it gets the flowers
- Everything drawn on a canvas stands on `src/drawing/`: `useDrawing.ts` loads the drawing code when the canvas is near, `stage.ts` sizes the canvas and runs the one clock, only while it is visible and at most about 60 times a second (120 Hz screens would otherwise do twice the work for the same slow swaying). No canvas grows beyond 8 million pixels, which only screens larger than a laptop's notice, and it gives its memory back when the page is left. A drawing itself only says what is where, how it moves and how it looks
- Planting: pressing the meadow above the footer, in the hero or on the 404 page grows a flower there (at most 40). A press higher up gives a taller one and chance adds the rest, between a little below and a little above the meadow at that place, so it stays clear of the headline (`settleHeight` in `meadow/plants.ts`). It is there until the visitor leaves the page, also in another language; when they come back the meadow is as it was at first (`meadow/planted.ts`)
- One wind (`src/drawing/breeze.ts`, `components/Breeze.tsx`): scrolling and opening a page send a gust across the screen. The meadow bows in a wave, the drawings on the service pages move and what is in the evening air drifts along. Anything new that is drawn should read the same wind (`breezeAt`) instead of making its own
- The evening moves on (`src/utils/evening.ts`, `landscape/Dusk.tsx`): on every page the visitor hasn't been to yet the closing sun stands lower, then it has set, and lights come on in the houses on the hills. Back and a language change keep a page's hour, a reload begins again; it is kept in memory only
- Evening air (`landscape/Air.tsx`, `airEngine.ts`): in the sky that closes every page there are a few petals in spring, lights over the grass in summer and leaves in autumn; in winter it is clear, because snow over the green meadow looked wrong. Behind the words, only while on screen, and not with reduced motion
- Travelling line (`TravellingLine` in the design system): the line under the current menu item moves to the next one (CSS anchor positioning; without it each word draws its own line). The header, the phone menu and, while the cards change, the project filter have view transition names of their own, so they stay live while the page behind them changes
- Garden (`src/components/garden/`): the "how the work goes" section on the home page stays in place while the visitor scrolls 3 screens, and a canvas shows an empty plot, the plan drawing itself seen from above, the works and an evening in the finished garden. `plot.ts` lists what is in the garden, in metres; `timeline.ts` says when each thing happens (one table, `WHEN`), where the camera is and where the story rests when a step is pressed (`walkToStep.ts` walks the page there; a touch, the wheel or a key ends the walk), all from one number (`progress`); `camera.ts` projects metres to pixels; `foliage.ts` paints leaves once and stamps them; `ground.ts`, `plan.ts`, `house.ts`, `planting.ts` and `evening.ts` each draw what their name says; `engine.ts` puts a frame together and follows the scroll with a little weight. `Process` opens the step that is happening and grows the stem beside it (`--story`). The code (about 9 KB) loads one screen ahead and runs only while visible. With reduced motion or on very low screens nothing is held in place: it shows the finished garden above the four steps (without scripts, just the steps)
- Photos in cards and service chapters drift slightly inside their frames while they cross the screen (`throughWindow` in the design system); the header is frosted glass (`frosted`), and buttons and photos give a little when pressed
- Where things appear while scrolling: the larger a thing, the sooner. Text, cards and photos dawn as soon as they come into view and are clear by a fifth of the screen; an empty place where a photo should be looks broken. Only the small stones of the path, with their grass, wait until they are clear of the thumb. The heights are in one place (`motion.reach` in `tokens.ts`, used through the `comingUp` mixin). The leaves of lists answer the visitor: on a page that has just opened none unfolds before they scroll, however high the list stands (on a large screen it is in view from the start). Then each unfolds once, a little above the lower edge, and stays open until the page is left; after Back they wait for the visitor again (`page/Unfolding.tsx` with the `unfoldOnce` mixin). The first photo and the first words of a page are simply there. Whatever is placed near the end of a page must still come up that far on every screen, or it never finishes
- Scroll effects (scene depth, the vine between the services (`services/Vine`), the opening `ProjectCover`, the setting sun in `Horizon`) are CSS scroll-driven animations: no scripts, and browsers without support show the finished state
- The way into a project (`PhotoMorph`, `src/utils/photoTravel.ts`, geometry in `photoPlace.ts`, look and timing in `GlobalStyles` under "The portal"): the pressed photo stays on the screen and travels to its place on the project's page. Around it the old page comes a little closer and dissolves from the photo outwards, and the new one appears the same way. It is React's `<ViewTransition>` with one addition: React leaves everything around a shared photo out of the transition, so the page would be cut in a single frame; naming the root element while the page changes brings it back. Only a photo that is on screen at both ends travels. Where it sets off from is noted at the press itself: a project that was open before can be there again before the next frame. Another link pressed on the way is followed as soon as its page is ready: until then the photo travels on, and then the transition ends early. Safari on iPhones shows such a transition only down to its address bar, and the strip behind the bar turned solid meanwhile. So there `pageSheet.ts` makes the same picture of the pages themselves: the page that was left goes on a sheet above the new one and under the top bar, exactly as it was seen last, and dissolves by the same rules in `GlobalStyles`, and both go on behind the bar. Only iPhones fetch that code, once the page is idle (`iosPart.ts`); a tap before it is there simply changes the page
- The way back: the browser puts the page back at once, at the place it was left, and the photo travels home into its card on a sheet above it, under the top bar. A swipe back on a phone is the browser's own animation and nothing is added to it. Scrolling or touching the page ends the journey at once. Changing the language opens no portal: the photos stay where they are and only the words change. Without view transitions or with reduced motion pages just switch
- Mist over photos (`mist` mixin, `isSoft` on `Photo`): on the home, projects and services pages, and on the small photos of other services, photos lie in a thin mist, a little of their own blurred light under morning cream, so they sit in the soft page. It clears under the pointer, under the finger and on the way into the page behind the photo. Everything on a project's own page is shown as it is. No CSS filter, so it costs nothing while scrolling
- Mosaic (`src/lib/mosaic.ts`, `components/page/Mosaic.tsx`): rows of two and three photos taking turns on a 12-column grid, for any number of photos. Used for projects and galleries; two columns on tablets, one on phones (two in galleries)
- Around the page: while the footer is at the lower edge of the screen, `html` and `body` turn dark too (`components/Ground.tsx`, `data-ground`). Pulling a page past its end shows that colour. Dark sections in between don't do this: Safari on iPhones may paint its address bar with the colour of `body`. Anything `sticky` or `fixed` that is nearly as wide or as high as the screen is a bar to Safari: the strip turns solid in its colour and stays so for as long as the element exists. Whatever is held uses the `heldInPlace` mixin, which makes the holder smaller than the screen and hides it, and shows its children, which reach over its sides (`HELD_OVERHANG`); Safari leaves those out. It also cuts what is held off at the bar, unless it stands in something with a layer of its own: that is `aroundHeld`, on the element the held one stays in. Nothing that covers the screen is `position: fixed`, it is a `WholeScreen` (`src/design-system/wholeScreen.ts`), and a view transition has another way on iPhones. So the page always goes on behind the bar; `architecture.test.ts` holds each of these
- The bar at the top (`components/navigation/barMovement.ts`): it is a part of the page, scrolls away with it and comes back with it, exactly under the finger, because the browser moves it and not a script. It is `sticky` inside a track as long as the way it may go; the script only moves the end of the track while the bar can't be seen or is all there. The first 24 px up don't bring it (somebody reading a line again), and a bar left halfway goes the rest of the way on the same spring as the phone menu. At the top of the page it has no fill; the further down, the more of its glass is there (`--over`). All that is for a finger. A wheel, a trackpad or a key moves the page in leaps, so there the bar keeps to the screen: 24 px one way or the other and it slides all the way in or out by itself, in about a third of a second, whatever the page does meanwhile. Only at the top of the page is it a part of the page there as well
- Server components with styled-components emit `<style>` tags next to their elements, so `:first-child` and similar selectors don't work there; pass a prop instead
- Whole screens (photo viewer, mobile menu) are a `WholeScreen`, which renders through the `Portal` primitive, so transformed ancestors (e.g. `Reveal`) can't re-anchor them
- Beside the page: a scrollbar that takes room of its own (Windows, a Mac with a mouse) has the colour of the section beside it, at half the height of the screen (`components/BesideBar.tsx`). A section with a background of its own tells its colours with `besideBar` (`src/lib/besideBar.ts`)
- `useBodyScrollLock` runs before paint and measures the scrollbar before hiding it, so locking never shifts the page sideways
- Photo viewer (`src/components/gallery/`): `PhotoViewer` goes around the page of a project and knows its photos; the cover (`ProjectCover`) and `Gallery` (mosaic) take theirs from it and open `Lightbox`. The photo grows out of its thumbnail and shrinks back into it (Web Animations on transform + clip-path; geometry in `geometry.ts`, unit-tested), shows the thumbnail's already-loaded file at once and fades in the full-size one (`lightbox` image preset) when it arrives; thumbnails download that file on hover/focus/press, and the two photos on each side stay mounted so they are ready. `useLightboxGestures` handles swipe (follows the finger, flick or 18 %), pull up/down to close, double-tap / click / pinch / trackpad-pinch zoom up to the photo's natural size, pan while zoomed, and two-finger trackpad swipes. Only transform and opacity animate; there is no backdrop blur. A history entry makes the phone Back button close it
- Contact details reach client components through `SiteSettingsProvider` (`useSiteSettings()`), filled once in the root layout; what is empty in Contentful isn't shown
- Project filter: cards are server-rendered with `data-category`; `ProjectFilter` hides non-matching ones with CSS and mirrors the choice in `?kategorija=`, so the page stays static. Each card knows its place in the whole walk (`src/lib/walk.ts`) and in its own category's short one, and cards glide between them (`document.startViewTransition`; on iPhones `cardsGlide.ts` moves the cards themselves, with the same timing, so the page goes on behind the address bar meanwhile; only they fetch it, and until it is there the cards simply change)
- The filter's own movement (`src/components/projects/filterMovement.ts`): the fill travels to the option that was picked, and on phones the row follows more slowly until that option stands in the middle. Row and fill are in their new places at once and only shown on the way (`translate`, `width`), so a swipe has nothing to fight with, and a second pick goes on from where they are. Nothing moves when a page opens with a category, after Back or with reduced motion
- The root layout sets `revalidate = 900`, so pages without their own data (about, contacts) still pick up contact details
- Phone menu swipe (`components/navigation/useDrawerSwipe.ts`, `drawerMovement.ts`): the drawer follows the finger and, let go, goes on at the finger's speed on a spring that never swings past its place. It can be caught and turned round on the way, and the menu button uses the same movement. The spring is handed to the browser as a finished animation of transform and opacity, so a busy page doesn't make it stutter. A swipe starts anywhere on the page or on the menu itself, since phones keep the screen edge for their own back gesture; form fields, the photo viewer and rows that scroll sideways keep their own gestures. `touch-action: pan-y` leaves vertical scrolling to the browser. It listens to touch events, not pointer events: Safari on iPhones takes the pointer away as soon as a sideways swipe is slightly slanted, and there the page is also told not to scroll along once a swipe has begun
- Back to top (`components/BackToTop.tsx`): shows after 1.5 screens, and only when the visitor scrolls back up or reaches the end, so it never covers what is being read; the ring around it is a CSS scroll-driven animation
- Clicking a link to the current page (nav item, logo, footer link) scrolls back to the top: `src/components/SamePageLinkScroll.tsx` intercepts it in the capture phase, before `next/link`

## Testing

Framework:

- Jest with `next/jest`
- Testing Library

Setup:

- tests never see `.env.local`: what a test needs from the environment it sets itself
- `next/image` is mocked in tests for cleaner output (`getImageProps` included, for image warm-up)
- jsdom has no layout or Web Animations: the photo viewer skips its animations there, so tests see the end state at once
- `src/utils/test-utils.tsx` renders components inside `NextIntlClientProvider` with the Latvian messages; `jest.config.mjs` lets Jest transform the ESM-only next-intl packages
- `jest.mock()` paths must be relative: SWC rewrites `@/` aliases in imports only
- drawings are tested on a stand-in canvas (`src/drawing/__mocks__/paper.ts`); what each has to hold to is in `testDrawings.ts` beside it, and a new engine needs only a list of the moments to try

Current suite:

- What is tested: the structure of the code (`src/__tests__/architecture.test.ts`: no circles, layers only use the ones below, every canvas on the shared stage, every page names the texts it sends), where the navigation, menu, footer, cards and gallery lead and what they are called (no snapshots: nobody could review them), every canvas drawing (each engine draws from its first moment to long after its last on a stand-in canvas that notes every stroke: no broken numbers, the same picture every time, fits a new size, one still picture with less motion, nothing left behind), mosaic layout (no row is ever left unfinished), the rhythm of the projects walk, the way a photo takes into its page and back, the length of the vine, the time of the year and the robin on the About page, photo viewer (navigation, closing, Back button, focus return, zoom and open/close geometry, every gesture with one finger, two fingers, a mouse and a trackpad), contact form behaviour (thank-you in place, errors by the button, the kept draft, what the message is about, the growing plant), typographic fixes, validation, the mail API route (paragraphs, spam checks, nobody turned away for a low score, error codes), the revalidation and health routes, one copy of the content for all pages with none of it lost past 1000 entries, contacts page, swiping the menu and the way it moves by itself, the back-to-top button, media-query hook, message catalogues in sync across languages, stored content translations complete, translation order (stored → DeepL → Latvian), rich-text formatting kept, meadow growth and scene colours, forest outline, services along the path, the garden's timeline, camera and plot, the four steps of the process section, pages put back by the Back button (also after a flick or a turned phone), changing the language in place, photos, words, the branch in its four seasons, leaves in form fields, global styles as plain CSS, language rules (which address leads where, with and without a chosen language), letters covered by the small font files, photo previews
- `npm run check` runs type-check + lint + tests side by side (`scripts/sideBySide.mjs`), and fails when the tests run less of the code than the floors in `jest.config.mjs` (every file counts, also one no test loads; `npm run test:coverage` shows them all). CI runs the same on every push
- `npm run walk` goes through the site in a real browser (`scripts/review/flows.mjs`, about 25 seconds): to a project and back, the menu, a change of language, the form in every state. It needs a build served on port 4055 and `REVIEW_OUT` set to a scratch folder; CI does both by itself

## Environment variables

The server reads them in one place, `src/lib/env.ts`. Any may be missing, so whoever reads one says what happens then.

Required for Contentful:

- `CONTENTFUL_SPACE_ID`
- `CONTENTFUL_ACCESS_TOKEN`

Required for contact mail:

- `EMAIL_SERVICE`
- `EMAIL_ADDRESS`
- `EMAIL_PASSWORD`
- `EMAIL_PASSWORD` is set for production and development only, so the form on staging can't send (it asks the visitor to try again or call)
- optional routing/sender overrides:
- `EMAIL_TO`, `EMAIL_FROM`
- for Gmail/Google Workspace, `EMAIL_PASSWORD` must be an App Password (16 chars)

Required for reCAPTCHA (without them the form works, but every message arrives marked as unsure):

- `GOOGLE_RECAPTCHA_SECRET_KEY` (server-side secret)
- `NEXT_PUBLIC_GOOGLE_RECAPTCHA_SITE_KEY` (client-side key)
- `GOOGLE_RECAPTCHA_SITE_KEY` (legacy client fallback still supported)

Recommended for SEO (canonical URLs, sitemap, link previews):

- `NEXT_PUBLIC_SITE_URL` (e.g. `https://brasika.lv`); falls back to Vercel's production domain, then `http://localhost:4000`

Optional, for Contentful text that has no stored translation yet (without it, such text shows in Latvian until it is added to `content-translations.json`):

- `DEEPL_API_KEY` - DeepL API Free key (ends in `:fx`; the Pro endpoint is used automatically for other keys)

Required for on-demand ISR:

- `REVALIDATE_SECRET`

## Deployment notes

- `master` is production: Vercel deploys it to the live site. `dev` goes into `master` only when the owner says so.
- `dev` is staging: Vercel builds it as a preview. Work branches start from `dev` and merge into `dev`.
- `claude/**` branches (one per Claude thread) don't deploy at all (`vercel.json`): the free plan allows 100 deployments a day. Look at them on http://localhost:4040 instead. A branch made before `vercel.json` needs `dev` merged into it first. The Ignored Build Step is no substitute: builds it cancels still count.
- `master` and `dev` are protected on GitHub: changes only through a pull request with a green `check`, no force pushes, no deleting, merge commits only. Merged branches are deleted by themselves.
- Only the live site is open to everybody. Staging and the addresses of single deployments ask for the owner's Vercel login; to show staging to somebody else, make a shareable link in Vercel.
- Functions run on Fluid compute (`vercel.json`), with 30 seconds for the contact form.
- A build fails when Contentful is unreachable or its keys are missing, so the previous deployment stays live. The GitHub check builds too, once it has the Contentful keys (see Monitoring and CI).
- `next.config.mjs` sends security headers with every response (no MIME sniffing, no framing by other sites, short referrer, no camera/microphone/location).
- For production quality, keep Contentful credentials valid in deployment env so pages render full content at build/ISR time.

## Before launch

What only the owner can do or decide:

- the real domain in Vercel (`NEXT_PUBLIC_SITE_URL`); search engines are let in with the next deploy (see SEO)
- a paid Vercel plan: the free one is for non-commercial sites
- `REVALIDATE_SECRET` in Vercel, with the webhook in Contentful (see Revalidation flow)
- the keys in Vercel saved again as "Secret"
- a privacy policy page: the contact form collects personal data, and the page needs the company's legal details
- real projects, photos and client quotes in place of everything tagged `placeholder` in Contentful, and the tag itself taken off the site settings, whose details are real
- the e-mail address confirmed
- if wanted, a DeepL key (`DEEPL_API_KEY`), so that new texts are translated by themselves

## Living document protocol

This file must be updated after every meaningful technical change. It says how things are, not how they came to be: what a change did and why is told in its [pull request](https://github.com/pwnsaur/landscaping-company/pulls?q=is%3Apr+is%3Amerged). Up to 25 December 2026 it was told here (`git show 3969ecc:README.md`, "Current status").  
Minimum update checklist per change:

1. Add/adjust affected architecture sections.
2. Update route/rendering/data-flow notes if behavior changed.
3. Update env/deployment notes if operational requirements changed.
4. Set the date at the top. Change the status line under it only when it is no longer true.
5. If a step, service or file path shown in `docs/how-it-works.svg` changed, edit the picture too (plain SVG text, edited by hand).
