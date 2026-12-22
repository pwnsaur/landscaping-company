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
npm run dev        # dev server, http://localhost:4000
npm run check      # tsc + eslint + jest — run before every commit
npm run start      # production build + server, http://localhost:4001
npx jest -u        # update snapshots after intended visual changes
```

If `node`/`npm` fail with `_volta_run_tool: command not found`, the shell's Volta wrapper is broken: prefix commands with `PATH="$HOME/.volta/bin:$PATH"` and call them via `command npm …`.

## Map

| Path | What |
|---|---|
| `docs/how-it-works.svg` | One-picture overview shown in the README. Edit it by hand when a step, service or path in it changes. |
| `src/design-system/` | **All visual decisions.** Tokens, primitives, mixins. Read its README before styling anything. |
| `src/app/[locale]/` | Routes. Pages compose templates + design-system primitives. `api/`, `sitemap.ts`, `robots.ts` and icons stay at `src/app/`. |
| `src/i18n/` | Locales and routing, locale-aware `Link`/router, message catalogues (`messages/{lv,en,ru}.json`), stored translations of CMS text (`content-translations.json`). |
| `src/lib/translation/` | Translation of Contentful content for `en`/`ru`: which fields (`units.ts`), stored translations then DeepL (`deepl.ts`), applying them (`localizeContent.ts`). |
| `src/components/brand/` | `Logo` wordmark and the leaf path. Favicon source: `src/app/icon.svg` (`npm run icons` rebuilds the PNG/ICO). |
| `src/components/meadow/` | Canvas meadow (home hero, footer). Scenes in `scenes.ts`; colours from `tokens.color.scene`. |
| `src/components/garden/` | Canvas garden on the home page (plot → plan → garden → evening while you scroll). Contents in metres: `plot.ts`; when things happen and where the camera is: `timeline.ts`; colours from `tokens.color.garden`. |
| `src/components/landscape/` | Drawn landscapes: `Landscape` (morning, home hero), `Horizon` (evening, closes every page), forest edges (`treeline.ts`). |
| `src/components/landscape/LeafShade.tsx` | Leaf shade moving over the top of every page but the home page. Its two masks in `public/shade/` come from `npm run shade`. |
| `src/components/seasons/` | Canvas tree in four seasons on the About page: one seeded tree (`tree.ts`), drawn per season (`engine.ts`), colours from `tokens.color.seasons`. |
| `src/components/home/` | Home page sections: hero, process, services list. |
| `src/components/services/`, `projects/`, `contacts/` | What those pages are made of: `ServiceChapters`, `ProjectMosaic`, `ProjectFilter`, `ProjectCover`, `ContactsContent`. |
| `src/components/page/` | Shared page parts: `PageIntro`, `Prose`, `Band` (dark section), `Mosaic`, `Photo` (every content photo), `PhotoMorph`, `Arrival` and `Words` (how a page's text appears), `FactList`, `LinkList`, `EmptyState`, `ClosingCta`. |
| `src/components/` | Feature components (navigation, cards, contact form, gallery, lightbox). |
| `src/lib/contentfulData.ts` | CMS queries (wrapped in React `cache`). Content model: README "Content model". |
| `src/lib/projects.ts`, `src/lib/siteSettings.ts` | Pure helpers for categories, related content and contact details. |
| `src/lib/site.ts` | Site URL, `pageMetadata()` for every page's metadata, Contentful link-preview image helper. |
| `src/lib/imagePresets.ts` | `sizes`/`quality` per image slot. Components and image warm-up must use the same preset. |
| `src/utils/` | Validation, reCAPTCHA loader, image warm-up, pages put back by the Back button (`pageReturn.ts`), hooks (`useDrawing` starts every canvas). |

## Styling rules (enforced by ESLint)

1. Import visual building blocks from `@/design-system` only.
2. No raw colours, font sizes/families, spacing, z-indexes or durations in components — use tokens (`color.*`, `text.*`, `space[n]`, `layout.*`, `z.*`, `transition()`). The lint error names the replacement.
3. Text goes through `<Text variant>`; buttons through `ButtonLink`/`Button`/`TextLink`; icons through `<Icon>`/`IconButton`; layout through `Page`, `Container`, `Stack`, `Inline`, `Grid`, `Split`.
4. Dark sections use the `theme.inverse` mixin; components inside adapt on their own. Don't add "on dark" props or colours.
5. Hover styles go through the `hover` mixin (or `media.canHover`); focus styling is global, don't add your own.
6. Need a value that doesn't exist? Add a semantic token in `src/design-system/tokens.ts` (with a comment saying what it's for), then use it. Don't inline it.
7. Text content sits on the page; `Surface` (a boxed panel) is only for interactive groups like the form.

## Languages

1. Never hard-code visitor-facing text. Add a key to `src/i18n/messages/lv.json` **and** write the English (`en.json`, British) and Russian (`ru.json`, polite «Вы») versions in the same change. `messages.test.ts` fails if keys or `{placeholders}` differ.
2. Read text with `useTranslations('namespace')` (client components and non-async server components) or `await getTranslations('namespace')` / `await getLocale()` (async server components and `generateMetadata`).
3. Links: `Link`/`useRouter`/`usePathname` from `@/i18n/navigation` (ESLint enforces it); `ButtonLink`/`TextLink` are already locale-aware. Write paths without a locale (`/projects`); for absolute URLs, JSON-LD and breadcrumbs use `localizedPath(locale, path)`.
4. Contentful data: call `getProjects(locale)` etc. Translations of CMS text live in `src/i18n/content-translations.json` (keyed by the Latvian text); DeepL fills gaps at runtime if configured. After content changes in Contentful, run `npm run translations`; if texts are missing, `--missing` lists them, translate them yourself to the same standard and `--merge` the file. New translatable fields go in `src/lib/translation/units.ts`. Category names come from the `categories` messages.
5. All three languages address the visitor politely: Latvian «jūs» (lower case), Russian «Вы». Keep it plain and warm, never stiff. Talk to the visitor, not about «the client».
6. Write plain spaces around dashes: `src/lib/typeset.ts` adds the non-breaking ones to messages and Contentful text.

## Verifying changes

- Visual: open `http://localhost:4000/design-system` (dev only) for tokens/components, then the affected pages at desktop (1280px) and mobile (375px), in Latvian and at least one of `/en`, `/ru` (Russian runs longest).
- `.claude/launch.json` has `brasika-dev` (port 4000) and `brasika-prod` (production build) preview configs.
- Every page is statically prerendered in all three languages with ISR (15 min). `npx next build` shows which routes are static.

## Gotchas

- Every page exports `generateMetadata` returning `await pageMetadata({ locale, ... })`. Next replaces `openGraph` per page, so partial objects drop tags.
- `jest.mock()` needs relative paths (SWC only rewrites `@/` in imports). Tests render with Latvian messages via `@/utils/test-utils`.

- Contentful MCP connector: `update_content_type` replaces the whole field list (send existing fields too), and `patch_entry` can't add a field that has no value yet (use `update_entry`). Keep `src/types/contentfulTypes.ts` and the README "Content model" table in sync with any model change. Placeholder entries carry the private `placeholder` tag.
- Language: everything a site visitor sees comes from the message catalogues or Contentful (Latvian source); everything for developers (code, comments, logs, the `/design-system` page, Contentful field names and help text) is English. Contentful content is entered in Latvian only.
- Fixed overlays (dialogs, drawers, floating buttons) must render through `Portal` from `@/design-system`. `Reveal` animates `transform`, which makes any ancestor a containing block for `position: fixed`.
- `styled(Text)` and `as` work normally (Text is a styled component). When wrapping a plain React component with `styled()`, use `forwardedAs` instead of `as`.
- In server components, styled-components puts `<style>` tags beside the elements: `:first-child`/`:nth-child` match the wrong thing (use a `$prop`), and React's `<ViewTransition>` would name the tag instead of the element (use `PhotoMorph`). Styles of an extended primitive (`styled(Text)`) land in `:where()`, so element rules in `GlobalStyles` must stay in `:where()` too.
- `ClosingCta`/`Horizon` must be the last child of `Page`: it cancels the page's bottom padding to meet the footer.
- Back and Forward must show a page exactly as it was left, from the first frame: no `scroll-behavior: smooth` (use `scrollToTop`), every entrance skips itself when `isReturningVisit()`, content photos go through `Photo`. Changing the language counts as the same page (`keepPage`).
- `GlobalStyles` is not a `createGlobalStyle`: changing the language replaces the root layout, and colours would be undefined for a moment. Keep it flat CSS.
- `PhotoMorph` names (`project-<slug>`, `service-<slug>`) may appear once per page.
- Design-system primitives take plain props (`gap`, `variant`, `size`) and filter them from the DOM (`components/styleProps.ts`). Your own styled components use `$transient` props.
- next/font exposes `--font-nunito` / `--font-source-serif`; tokens reference them. Don't name tokens `--font-*` after those. Before changing a font, look at Ā Ē Ī Ū Ģ Ķ and Cyrillic at a large size (`/design-system`, Typography): several Google serifs draw Latvian macrons wrong.
- TypeScript 7 is installed side by side with the TS 6 API (`typescript` → `@typescript/typescript6`) because typescript-eslint needs it.
