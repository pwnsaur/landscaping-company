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

Marketing site for a Latvian landscaping company. Next.js 16 App Router, React 19, styled-components 6, Contentful CMS, TypeScript 7. All user-facing copy is **Latvian with correct diacritics** (ā, ē, ī, ū, č, ģ, ķ, ļ, ņ, š, ž).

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
| `src/design-system/` | **All visual decisions.** Tokens, primitives, mixins. Read its README before styling anything. |
| `src/app/` | Routes. Pages compose templates + design-system primitives. |
| `src/components/brand/` | `Logo` wordmark and the leaf path. Favicon source: `src/app/icon.svg` (`npm run icons` rebuilds the PNG/ICO). |
| `src/components/page/` | Page templates: `PageIntro`, `ListingPageTemplate`, `DetailPageTemplate`, `ClosingCta`. |
| `src/components/` | Feature components (navigation, cards, contact form, gallery, lightbox). |
| `src/lib/contentfulData.ts` | CMS queries (wrapped in React `cache`). Content model: README "Content model". |
| `src/lib/projects.ts`, `src/lib/siteSettings.ts` | Pure helpers for categories, related content and contact details. |
| `src/lib/site.ts` | Site URL, `pageMetadata()` for every page's metadata, Contentful link-preview image helper. |
| `src/lib/imagePresets.ts` | `sizes`/`quality` per image slot. Components and image warm-up must use the same preset. |
| `src/utils/` | Validation, reCAPTCHA loader, image warm-up, hooks. |

## Styling rules (enforced by ESLint)

1. Import visual building blocks from `@/design-system` only.
2. No raw colours, font sizes/families, spacing, z-indexes or durations in components — use tokens (`color.*`, `text.*`, `space[n]`, `layout.*`, `z.*`, `transition()`). The lint error names the replacement.
3. Text goes through `<Text variant>`; buttons through `ButtonLink`/`Button`/`TextLink`; icons through `<Icon>`/`IconButton`; layout through `Page`, `Container`, `Stack`, `Inline`, `Grid`, `Split`.
4. Dark sections use the `theme.inverse` mixin; components inside adapt on their own. Don't add "on dark" props or colours.
5. Hover styles go through the `hover` mixin (or `media.canHover`); focus styling is global, don't add your own.
6. Need a value that doesn't exist? Add a semantic token in `src/design-system/tokens.ts` (with a comment saying what it's for), then use it. Don't inline it.
7. Text content sits on the page; `Surface` (a boxed panel) is only for interactive groups like the form.

## Verifying changes

- Visual: open `http://localhost:4000/design-system` (dev only) for tokens/components, then the affected pages at desktop (1280px) and mobile (375px).
- `.claude/launch.json` has `brasika-dev` (port 4000) and `brasika-prod` (production build) preview configs.
- Pages are statically prerendered with ISR (15 min); `npx next build` shows which routes are static.

## Gotchas

- Every page exports metadata via `pageMetadata()` (or `generateMetadata` returning it). Next replaces `openGraph` per page, so partial objects drop tags.

- Contentful MCP connector: `update_content_type` replaces the whole field list (send existing fields too), and `patch_entry` can't add a field that has no value yet (use `update_entry`). Keep `src/types/contentfulTypes.ts` and the README "Content model" table in sync with any model change. Placeholder entries carry the private `placeholder` tag.
- Language: everything a site visitor sees is Latvian; everything for developers (code, comments, logs, the `/design-system` page, Contentful field names and help text) is English.
- Fixed overlays (dialogs, drawers, toasts) must render through `Portal` from `@/design-system`. `Reveal` animates `transform`, which makes any ancestor a containing block for `position: fixed`.
- `styled(Text)` and `as` work normally (Text is a styled component). When wrapping a plain React component with `styled()`, use `forwardedAs` instead of `as`.
- Design-system primitives take plain props (`gap`, `variant`, `size`) and filter them from the DOM (`components/styleProps.ts`). Your own styled components use `$transient` props.
- next/font exposes `--font-nunito` / `--font-newsreader`; tokens reference them. Don't name tokens `--font-*` after those.
- TypeScript 7 is installed side by side with the TS 6 API (`typescript` → `@typescript/typescript6`) because typescript-eslint needs it.
