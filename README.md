# brasika site

Living technical documentation for the Brasika web app.  
Last updated: 2026-12-17

## Purpose

This project is a content-driven marketing website for a landscaping company.
It is optimized for:

- fast page loads
- static-first rendering
- simple content updates via Contentful
- predictable styling with shared UI primitives and theme tokens

## Stack

- Next.js 16.5 (App Router, Turbopack)
- React 19.3
- TypeScript 7 (native compiler) via the side-by-side setup Next.js documents: `@typescript/native` is `typescript@7` and provides `tsc` (also used by `next build`); the `typescript` package is aliased to `@typescript/typescript6` so typescript-eslint still has the TS 6 compiler API (`tsc6` runs TS 6). Drop the alias once typescript-eslint supports TS 7 natively
- styled-components 6
- Contentful delivery API
- Nodemailer 10 + reCAPTCHA v3 for contact form delivery
- Jest + Testing Library + jest-styled-components

## Runtime and toolchain

- Node: `26.x` LTS (also pinned via Volta to `26.15.0`)
- Package manager: `npm` (npm 11.21+ blocks install scripts unless allowed; `@parcel/watcher` is denied since a prebuilt binary is used)

## Scripts

- `npm run dev` - local dev server on port `4000`
- `npm run build` - production build
- `npm run start` - build + start production server on port `4001`
- `npm run analyze` - interactive bundle analyzer (Turbopack)
- `npm run lint` - ESLint
- `npm run lint:fix` - ESLint with autofix
- `npm run check` - generate Next types (`next typegen`, needed on a clean checkout/CI) + type-check + lint + tests (run before committing)
- `npm run test` - Jest test run
- `npm run watch` - Jest watch mode
- `npm run test:coverage` - Jest coverage

## App architecture

### Route map

App Router pages:

- `/` - home (parallax hero + CTA panels)
- `/services` - service listing
- `/services/[slug]` - service detail
- `/projects` - project listing
- `/projects/[slug]` - project detail
- `/about` - company overview
- `/contacts` - contact funnel + form
- `/_not-found` - custom 404

API routes:

- `/api/send-mail` - sends contact form mail (with reCAPTCHA server-side verification)
- `/api/revalidate` - secure on-demand revalidation endpoint

### Rendering strategy (current)

Static-first:

- marketing pages are statically generated
- dynamic route variants (`[slug]`) are prebuilt using `generateStaticParams`
- content pages use ISR (`revalidate = 900`) for periodic cache refresh capability

Practical implication:

- best TTFB and predictable UX
- content remains mostly static between deploys
- webhook revalidation is available when immediate refresh is needed

## Data layer

### Contentful integration

Core files:

- `src/lib/contentfulClient.ts` - singleton Contentful client with env validation
- `src/lib/contentfulData.ts` - fetch helpers for projects, services, testimonials, site settings and slug lookups
- `src/lib/projects.ts` - pure helpers: category slugs and filter options, related projects, service ↔ project and testimonial ↔ project lookups
- `src/lib/siteSettings.ts` - contact details as plain data (`SiteSettings`), `tel:` hrefs, social links
- `src/types/contentfulTypes.ts` - TypeScript mirror of the content model (keep in sync)
- `src/utils/contentfulAsset.ts` - media/asset normalization helpers

If Contentful fetch fails, data helpers return safe fallbacks (`[]`, `null` or empty settings) and log the error.

### Content model

Space `d0htnyx1pfqm`, environment `master`, one locale (`en-US`; the copy itself is Latvian). Claude can edit it through the Contentful MCP connector. The site only reads published entries.

| Type | Fields | Used for |
|---|---|---|
| `project` | `title`, `slug`, `content` (rich text), `excerpt`, `coverImage`, `date`, `images` (≤10), `category`, `services` (links to `service`, ≤6) | Listing with category filter, detail page with facts, gallery, quote, related projects |
| `service` | `title`, `slug`, `description` (rich text), `excerpt`, `coverImage`, `order` | Listing (sorted by `order`, then title) and detail page; the detail page lists projects that link to it |
| `testimonial` | `quote` (20–420 chars), `author`, `context`, `project` (optional link) | Home page quotes (newest 3); the linked project's page shows its quote |
| `siteSettings` | `title`, `phone`, `email`, `address`, `serviceArea`, `hours`, `facebook`, `instagram`, `aboutImage` | One entry. Contact details in the footer, contacts page, mobile menu and business JSON-LD; `aboutImage` is the About page photo. Empty fields are hidden |

- `project.category` is a dropdown: `Privātie dārzi`, `Terases un atpūtas zonas`, `Segumi un celiņi`, `Apstādījumi`, `Uzņēmumu teritorijas`, `Publiskās teritorijas`. The same list (in display order) is `PROJECT_CATEGORIES` in `contentfulTypes.ts`; change both together.
- Slugs are validated as lowercase ASCII with hyphens (`gimenes-darzs-adazos`).
- Gallery alt text comes from the asset's Contentful description, or falls back to "{project title} foto N no M".
- All current content is realistic placeholder copy (fictional projects, clients and contact details over stock photos), tagged `placeholder` in Contentful (private tag; filter by it in the entry list). Replace and untag before launch.
- Content-model changes through the MCP connector: `update_content_type` replaces the whole field list, so always send every existing field too. `patch_entry` can't add a field that has no value yet; use `update_entry` for that.

### Revalidation flow

`/api/revalidate` (Contentful webhook target):

- any content change revalidates the whole site (`revalidatePath('/', 'layout')`): entries are cross-linked and contact details appear on every page, and the site is small
- `{ "path": "/projects" }` in the body revalidates just that path

Auth:

- secret is validated from query `?secret=...` or `x-revalidate-secret` header

## Contact flow

Client:

- `src/app/contacts/page-client.tsx`
- `src/components/contactForm/*`
- loads reCAPTCHA v3 on demand via `src/utils/recaptcha.ts` with `NEXT_PUBLIC_GOOGLE_RECAPTCHA_SITE_KEY`
- form submission is handled by `src/utils/submitEmail.ts` (plain async function, not a hook)
- form now has shared client/server validation, inline field errors, submission timeout handling, and anti-spam honeypot + fill-time checks

Server:

- `src/app/api/send-mail/route.ts`
- verifies reCAPTCHA token against Google (action + score threshold)
- validates/sanitizes payload server-side before mail send
- sends mail via Nodemailer with safe sender/reply-to handling

## Styling system

All visual decisions live in `src/design-system/` — see [src/design-system/README.md](src/design-system/README.md) for tokens, typography roles, components and rules. Live reference in dev: `http://localhost:4000/design-system`.

- tokens (`tokens.ts`) are emitted as CSS custom properties and consumed through typed references (`color.text.muted` → `var(--color-text-muted)`); no ThemeProvider
- themes re-point colour variables for a subtree: `theme.inverse` makes the hero, footer and toast dark, and every component inside adapts (no "on dark" variants)
- translucent colours are `color-mix()` of palette colours; shadows are layered from one shade colour
- one `<Text variant>` component for all typography (12 roles, each with its own fluid size and reading measure), `ButtonLink`/`Button`/`TextLink`, `Icon` + `IconButton` (one SVG icon set), layout primitives (`Page`, `Container`, `Stack`, `Inline`, `Grid`, `Split`), `Surface`, `MediaFrame`, `Field*`, `Reveal`, `Portal`
- primitives take plain props (`<Stack gap={4}>`, `<ButtonLink variant='secondary'>`); feature styled components keep `$transient` props
- type and page rhythm are fluid via `fluid(min, max)` (rem + vw, interpolated 360 → 1280px, zoom-safe); four breakpoints (`sm` 640, `md` 768, `lg` 1024, `xl` 1280) written as non-overlapping range queries
- hover styles apply only on hover-capable devices (`hover` mixin); one global `:focus-visible` ring follows the theme
- ESLint (`no-restricted-syntax` in `eslint.config.mjs`) rejects raw colours, font sizes/families, spacing, z-indexes and durations outside `src/design-system`
- brand: `src/components/brand/Logo.tsx` is the wordmark (live text in the display serif, with a clay leaf leaning left as the dot of the "i"; follows themes). The favicon `src/app/icon.svg` is the same "i" and leaf on a pine tile; `npm run icons` regenerates `src/app/apple-icon.png` and `public/favicon.ico` from it
- page templates live in `src/components/page/` (`PageIntro`, `ListingPageTemplate`, `DetailPageTemplate`, `ClosingCta`)
- agent/contributor guide: `AGENTS.md` (imported by `CLAUDE.md`)

## Performance

- every page is prerendered static (ISR 15 min), so HTML is served from cache
- fonts load via `next/font/google` (self-hosted, preloaded, size-matched fallbacks: no layout shift on swap)
- `experimental.inlineCss` inlines CSS into the HTML (no render-blocking stylesheet request)
- LCP images use `preload` (Next 16 replacement for `priority`); hero is AVIF at quality 50
- collection cards use default `Link` prefetching, so detail pages open instantly from listings
- image warm-up: after any page loads and the browser is idle, `components/ImageWarmup.tsx` (mounted in the root layout) downloads the images other pages show first (first 6 project and service cards, About and home heroes), one at a time at low priority; skipped on data-saver / 2G-3G connections
- hovering, focusing or touching a card downloads and decodes its detail-page cover, so it is on screen within a frame of the click
- every image slot uses a shared preset from `src/lib/imagePresets.ts` (`sizes` + `quality`); warm-up and components must use the same preset so the warmed request is byte-identical and served from cache
- reCAPTCHA (~850 KB of Google scripts) loads on demand when the visitor first interacts with the contact form (`src/utils/recaptcha.ts`); the floating badge is hidden and the required Google notice is shown in the form intro
- `.claude/launch.json` has a `brasika-prod` preview config for measuring the production build

## SEO

- every page builds its metadata with `pageMetadata()` (`src/lib/site.ts`): title, description, canonical URL, Open Graph and Twitter tags
- project/service pages use `generateMetadata` with the entry's title/excerpt; their link preview is the cover image cropped to 1200×630 by Contentful's image API
- default preview image: `public/og-image.jpg` (home hero cropped to 1200×630)
- `app/sitemap.ts` (static routes + all projects/services, ISR 15 min) and `app/robots.ts` (blocks `/api/` and `/design-system`)
- JSON-LD (`src/lib/structuredData.ts`): the business on every page, `CreativeWork`/`Service` + `BreadcrumbList` on detail pages

## Accessibility

- skip link ("Pāriet uz saturu") targets `<main id="main">` (set by the `Page` primitive)
- lightbox and mobile menu trap focus (`useFocusTrap`), close on Escape and return focus to the opener
- gallery thumbnails are buttons; the lightbox works on touch with swipe left/right and swipe down to close

## Monitoring and CI

- Vercel Web Analytics and Speed Insights (cookieless) are mounted in the root layout; enable both in the Vercel project dashboard
- GitHub Actions (`.github/workflows/check.yml`) runs `npm run check` on pushes to `dev`/`master` and on pull requests

## Key implementation patterns

- App shell composition: `layout.tsx -> Providers -> AppShell -> Layout`
- Styled-components SSR: `src/lib/StyledComponentsRegistry.tsx`
- Defensive content rendering: null-safe fetch + `notFound()` for missing slugs
- Shared card/template abstractions for listings/details to reduce duplication
- Home parallax loop is `requestAnimationFrame` + `IntersectionObserver` throttled to reduce unnecessary scroll work
- Home hero anchors the headline bottom-left over the photo, with safe-area-aware bottom padding; the scroll hint is an animated line that fades once the user scrolls
- Fixed overlays (lightbox, mobile menu, form toast) render through the `Portal` primitive, so transformed ancestors (e.g. `Reveal`) can't re-anchor them
- Contact form loads reCAPTCHA on first interaction; its action row reflows on small screens
- Contact details reach client components through `SiteSettingsProvider` (`useSiteSettings()`), filled once in the root layout; `ContactDetails` renders only the fields that exist
- Project filter: cards are server-rendered with `data-category`; `ProjectFilter` hides non-matching ones with CSS and mirrors the choice in `?kategorija=`, so the page stays static
- The root layout sets `revalidate = 900`, so pages without their own data (about, contacts) still pick up contact details
- Clicking a link to the current page (nav item, logo, footer link) scrolls back to the top: `src/components/SamePageLinkScroll.tsx` intercepts it in the capture phase, before `next/link`

## Testing

Framework:

- Jest with `next/jest`
- Testing Library + `jest-styled-components`

Setup:

- `jest.setup.js` loads `.env.local` in quiet mode for tests
- `next/image` is mocked in tests for stable snapshots and cleaner output
- components that render through `Portal` snapshot `baseElement` (the whole `<body>`), since their output is not inside the render container

Current suite:

- 42 tests: component snapshots (layout, navigation, cards, form, gallery, lightbox), contact form behaviour, validation, contacts page, media-query hook
- `npm run check` runs type-check + lint + tests; CI runs the same on every push

## Environment variables

Required for Contentful:

- `CONTENTFUL_SPACE_ID`
- `CONTENTFUL_ACCESS_TOKEN`

Required for contact mail:

- `EMAIL_SERVICE`
- `EMAIL_ADDRESS`
- `EMAIL_PASSWORD`
- optional routing/sender overrides:
- `EMAIL_TO`, `EMAIL_FROM`
- for Gmail/Google Workspace, `EMAIL_PASSWORD` must be an App Password (16 chars)

Required for reCAPTCHA:

- `GOOGLE_RECAPTCHA_SECRET_KEY` (server-side secret)
- `NEXT_PUBLIC_GOOGLE_RECAPTCHA_SITE_KEY` (client-side key)
- `GOOGLE_RECAPTCHA_SITE_KEY` (legacy client fallback still supported)

Recommended for SEO (canonical URLs, sitemap, link previews):

- `NEXT_PUBLIC_SITE_URL` (e.g. `https://brasika.lv`); falls back to Vercel's production domain, then `http://localhost:4000`

Required for on-demand ISR:

- `REVALIDATE_SECRET`

## Deployment notes

- Vercel auto-deploys from the `dev` branch.
- Build can still succeed when Contentful is temporarily unreachable because fetch helpers fail safely.
- For production quality, keep Contentful credentials valid in deployment env so pages render full content at build/ISR time.

## Current status (high level)

- Next.js 16.5 App Router, React 19.3, TypeScript 7, Node 26 LTS; all dependencies current.
- Every route is statically prerendered with ISR; webhook revalidation is available.
- "Editorial calm" visual direction implemented on a token-based design system (`src/design-system/`): semantic tokens, themes, fluid type, one prop convention, SVG icons, ESLint guardrails and a dev-only `/design-system` reference page.
- Performance: self-hosted preloaded fonts, inlined CSS, preloaded hero images, route prefetching, idle-time image warm-up, on-demand reCAPTCHA.
- SEO: per-page metadata and link previews, sitemap, robots, JSON-LD for the business and detail pages.
- Accessibility: skip link, focus-trapped dialogs, keyboard-operable gallery, Latvian labels throughout.
- Lightbox works on desktop and touch (swipe), always fills the viewport.
- Navigation: clicking the current page's nav item, logo or footer link scrolls back to the top.
- Content features: project categories with a shareable filter (a swipeable chip row on phones), project facts (category, services), client quotes (home + project), "similar projects" by category, service pages list other services then their projects, contact details and the About photo from Contentful.
- Content: 15 realistic placeholder projects across Latvia, 5 services in process order, 4 client quotes and placeholder contact details, all tagged `placeholder` in Contentful.
- Monitoring: Vercel Analytics + Speed Insights wired in (need enabling in the dashboard); GitHub Actions check on push.
- Brand: leaf wordmark logo (leaf leaning left), matching favicon and Apple touch icon (also used as the logo in structured data).
- Open items that need owner input: production domain (`NEXT_PUBLIC_SITE_URL`); replace everything tagged `placeholder` in Contentful (projects and photos, client quotes, contact details, About photo) before launch.

## Living document protocol

This file must be updated after every meaningful technical change.  
Minimum update checklist per change:

1. Add/adjust affected architecture sections.
2. Update route/rendering/data-flow notes if behavior changed.
3. Update env/deployment notes if operational requirements changed.
4. Update “Current status” so this document reflects reality.
