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
- `npm run check` - type-check + lint + tests (run before committing)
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
- `src/lib/contentfulData.ts` - fetch helpers for services/projects and slug lookups
- `src/utils/contentfulAsset.ts` - media/asset normalization helpers

If Contentful fetch fails, data helpers return safe fallbacks (`[]` or `null`) and log the error.

### Revalidation flow

`/api/revalidate` supports:

- full default route revalidation
- direct path revalidation (`payload.path`)
- model-aware revalidation for Contentful `service` and `project` entries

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
- one `<Text variant>` component for all typography (12 fluid roles), `ButtonLink`/`Button`/`TextLink`, layout primitives (`Page`, `Container`, `Stack`, `Inline`, `Grid`, `Split`), `Surface`, `MediaFrame`, `Field*`, `Reveal`
- four breakpoints (`sm` 640, `md` 768, `lg` 1024, `xl` 1280); spacing and type are fluid, so most layouts need none
- ESLint (`no-restricted-syntax` in `eslint.config.mjs`) rejects raw colours, font sizes/families, spacing, z-indexes and durations outside `src/design-system`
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
- Home hero keeps content higher in viewport and uses safe-area-aware bottom offsets for better device fit
- Home scroll hint is viewport-anchored and auto-fades once user starts scrolling
- Contact form action row now reflows responsively and form field row collapses earlier on tablet widths

## Testing

Framework:

- Jest with `next/jest`
- Testing Library + `jest-styled-components`

Setup:

- `jest.setup.js` loads `.env.local` in quiet mode for tests
- `next/image` is mocked in tests for stable snapshots and cleaner output

Current suite:

- component/snapshot-heavy tests for layout, navigation, cards, form, image components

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

- App Router migration completed.
- Next.js 16 + React 19 migration completed.
- Static-first rendering with ISR is in place.
- Styling system foundations are in place and broadly adopted across pages/components.
- Landing page hero/panels received a stability pass (softer parallax, simpler vertical flow, mobile-safe defaults).
- Landing page shell/spacing now avoids blank zones before footer and keeps hero callouts visible on small displays.
- Contacts page card/form sizing and responsive layout were tightened for more consistent structure across breakpoints.
- Contact form validation/submission pipeline was hardened (shared validation, anti-spam checks, safer mail handling, clearer user feedback).
- Design-system consistency pass completed across shared primitives and major shared components (nav/footer/cards/templates/forms).
- Tests/build are green after style-system refactors and test harness cleanup.
- Codebase cleanup pass completed: real bugs fixed in `ZoomedImage` (derived state, aspect ratio, disabled-on-div), responsiveness unified through `media.ts` helpers with no remaining inline breakpoints, JS-based hydration-sensitive layout detection replaced with CSS and capability queries, dead utility files removed, code quality improvements across `ErrorBoundary`, `theme`, `ContactForm`, `useOnScreen`, and `submitEmail`.

## Living document protocol

This file must be updated after every meaningful technical change.  
Minimum update checklist per change:

1. Add/adjust affected architecture sections.
2. Update route/rendering/data-flow notes if behavior changed.
3. Update env/deployment notes if operational requirements changed.
4. Update “Current status” so this document reflects reality.
