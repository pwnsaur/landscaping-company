# Design system

Everything visual in the site comes from here. Import from `@/design-system`:

```tsx
import { Text, ButtonLink, Stack, color, space, media } from '@/design-system';
```

Live reference (dev only): **http://localhost:4000/design-system**

## Direction — "editorial calm"

Warm linen paper, deep pine greens, one clay accent used sparingly. Serif headlines (Newsreader) over a friendly sans (Nunito). Photography carries the weight; text sits directly on the page with generous, fluid spacing. Boxes are reserved for interactive groups. Motion is slow and quiet.

## Files

| File | Role |
|---|---|
| `tokens.ts` | **Source of truth.** Palette (raw tonal scales) → semantic tokens (what a value is *for*). Edit values here. |
| `vars.ts` | Turns tokens into CSS custom properties and typed references (`color.text.muted` → `var(--color-text-muted)`). |
| `mixins.ts` | `text.*` typography mixins, `focusRing`, `transition()`, `visuallyHidden`. |
| `media.ts` | `media.down(bp)` / `media.up(bp)` and raw `media.query.*` strings for `matchMedia`. |
| `GlobalStyles.ts` | Declares the CSS variables on `:root`, reset and element defaults. |
| `components/` | Primitives (below). |

Tokens are CSS variables, so there is no ThemeProvider: they work in server and client components alike, and are inspectable in devtools.

## Tokens

| Group | Use for | Examples |
|---|---|---|
| `color.bg` | Backgrounds | `canvas` (page), `surface` (panels, fields), `sunken` (media placeholder), `inverse` (dark brand) |
| `color.text` | Text | `primary`, `strong` (headings), `muted` (leads), `subtle` (captions), `accent` (eyebrows), `link`, `inverse` |
| `color.border` | Lines | `subtle` (hairlines), `default` (controls), `strong`, `inverse` |
| `color.action` | Interactive fills | `primary`, `primaryHover`, `ghostHover`, `selected` |
| `color.accent` | Clay highlights | `default`, `strong`, `soft` |
| `color.focus`, `color.feedback`, `color.overlay`, `color.gradient` | Focus rings, errors, scrims, photo shade, dark gradient |
| `space[n]` | Gaps and padding | 4px steps: `space[4]` = 1rem, `space[8]` = 2rem, up to `space[32]` |
| `layout` | Page rhythm (fluid) | `gutter`, `pageTop`, `pageBottom`, `section`, `sectionHead`, `measure`, container widths |
| `radius` | Corners | `sm`, `md` (fields, gallery), `lg` (media, panels), `pill` (buttons) |
| `shadow` | Elevation | `sm`, `md`, `lg`, `lift` (primary hover), `drawer`, `textOnImage` |
| `motion` | Timing | `duration.fast/base/slow/slower`, `easing.standard/emphasized/out` |
| `z` | Stacking | `raised` (local), `nav`, `overlay`, `toast` |
| `breakpoints` | Layout changes only | `sm` 640, `md` 768, `lg` 1024, `xl` 1280 — via `media` |

## Typography roles

Use `<Text variant>` (or `${text.role}` inside a styled component). Sizes are fluid; no breakpoints needed.

| Variant | Element | Use |
|---|---|---|
| `display` | h1 | Home hero only |
| `headline` | h1 | Page titles |
| `title` | h2 | Big statements, closing CTAs |
| `heading` | h2 | Section headings |
| `subheading` | h3 | Card titles, value names |
| `lead` | p | Intro paragraph under a title (muted) |
| `prose` | p | Long-form reading text |
| `body` | p | Default copy |
| `small` | p | Notes, footer meta |
| `label` | span | Buttons, form labels, nav |
| `eyebrow` | p | Small uppercase kicker above a heading (clay) |
| `caption` | span | Errors, counters, image credits |

`tone` sets colour (`primary`, `strong`, `muted`, `subtle`, `accent`, `link`, `inverse`, `inverseMuted`, `inherit`); each variant has a sensible default. `as` overrides the element, `align` and `measure` (limit line length) are optional.

```tsx
<Stack $gap={4}>
  <Text variant='eyebrow'>Projekti</Text>
  <Text variant='headline'>Piemēri ar reāliem pārveidojumiem</Text>
  <Text variant='lead' measure>…</Text>
</Stack>
```

## Components

| Component | Props | Notes |
|---|---|---|
| `Text` | `variant`, `tone`, `as`, `align`, `measure` | All text. |
| `ButtonLink` / `Button` | `$variant` primary · secondary · inverse · light, `$size` sm · md, `$fullWidth` | One `primary` per view. `inverse`/`light` on dark or photos. |
| `TextLink` | `$tone` default · inverse, `$arrow` forward · back · none | Quiet links next to a button, "see all", back links. |
| `IconButton` + `IconGlyph` | `$variant` outline · glass, `$size` md · lg | Always set `aria-label`. |
| `Page` | `$flush` | Route `<main>` with page padding; children are spaced by `layout.section`. |
| `Container` | `$size` narrow · content · wide | Max width + gutter. Every section starts with one. |
| `Stack` | `$gap`, `$align` | Vertical flow. Default building block. |
| `Inline` | `$gap`, `$align`, `$justify`, `$wrap` | Horizontal, wrapping rows. |
| `Grid` | `$min`, `$gap`, `$rowGap` | Auto-fill card grid; no breakpoints needed. |
| `Split` | `$ratio`, `$gap`, `$align`, `$stackBelow` | Two columns that stack on smaller screens. |
| `Surface` | `$padding` | Raised panel — only for interactive groups. |
| `MediaFrame` | `$ratio`, `$radius` | Rounded image frame with loading tone; put `next/image fill` inside. |
| `Rule` / `Divider` | `$tone` (Divider) | Short accent line / full hairline. |
| `Field`, `FieldLabel`, `FieldInput`, `FieldTextarea`, `FieldMeta`, `FieldError`, `FieldHint` | — | Form controls with focus and `aria-invalid` states. |
| `Reveal` | — | Fade-up on scroll (CSS scroll-driven, no JS, respects reduced motion). |
| `Portal` | — | Renders children at the end of `<body>`. **Every `position: fixed` overlay (dialog, drawer, toast) must use it**: an ancestor with `transform`/animation (e.g. `Reveal`) would otherwise pin the overlay to that section instead of the screen. |

`$gap` accepts a spacing step (`4`, `8`, …) or `'section'` / `'sectionHead'`.

## Rules

Enforced by ESLint outside this folder (`no-restricted-syntax` in `eslint.config.mjs`):

- No raw colours (`#…`, `rgb()`, `hsl()`), font sizes, font families, spacing (`margin`/`padding`/`gap` with units), z-indexes, or duration+easing pairs.
- Dimensions of a specific element (icon size, max-width of a heading) may be raw; anything that expresses the system (colour, type, rhythm) may not.

## Changing the system

- **Tweak a value**: edit `tokens.ts`. Every usage updates.
- **New role**: add a semantic token with a comment explaining its purpose, then use it. Prefer extending an existing group over creating a new one.
- **New primitive**: add it to `components/`, export it from `index.ts`, add it to this README and to `app/design-system/page.tsx`.
- After visual changes: check `/design-system`, the affected pages at 1280px and 375px, and run `npx jest -u` for intended snapshot changes.
