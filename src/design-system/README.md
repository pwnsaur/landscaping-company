# Design system

Everything visual in the site comes from here. Import from `@/design-system`:

```tsx
import { Text, ButtonLink, Stack, color, space, media } from '@/design-system';
```

Live reference (dev only): **http://localhost:4000/design-system**

## What it should feel like

**You come through a gate into a garden on a mild morning. Nobody hurries you. You look around, something catches your eye, you walk on.** Every decision about the look serves that. When a rule below and this feeling disagree, the feeling wins.

| We want visitors to feel | So we | And never |
|---|---|---|
| **Warm.** Sun on paper, not a clinic | Use creams that lean towards the sun: the page, a deeper cream to write on, a peach cream under arrows | Use pure white, cold grey or a hard outline on a light page |
| **Invited.** The gate stands open | Suggest once, in the right place, in a calm voice: one green button where a visitor has seen enough to want it | Follow the visitor around, float over the page, repeat a request, use an alarm colour or a hurry |
| **At ease.** Room to breathe | Say each thing once and leave space around it. Empty space is part of the picture | Fill a gap because it is there, label what explains itself |
| **Sure-footed.** The path is clear | Let shapes tell what they do (next section) | Make visitors guess, or explain with a sign what the shape should have said |
| **In a living place** | Let things grow, sway and answer (`Alive, not animated`) | Put on a show |
| **In harmony.** Nothing is out of tune | Take every colour from the same garden and light. Photos are the loudest thing on a page | Let one element shout, even if it "works" |
| **A little enchanted.** Each page is a doorway | Reveal bit by bit: a photo grows into its page, a plot becomes a garden, dusk closes the day | Show everything at once, or make anyone wait for the magic |

**Before calling something done**, look at the whole page, not the part you changed, on a phone:

1. Does it invite, or does it push? If it would annoy you on the third visit, it pushes.
2. Blur your eyes. Is it in balance, with one quiet centre? Does any spot jump out that isn't a photo?
3. What can be taken away? Take it away.
4. Would you like to stay a moment longer?

**Learned the hard way** (December 2026, tried and rejected by the owner): a berry-red contact button (absurd here: no bright red on anything to press), a contact pill floating over the page on phones (spammy), white form fields (clinical), a contact page with icons, labels and every detail we had (cluttered). All were clear, and clear was not enough.

Where this comes from: Christopher Alexander's living places (strong centres, echoes, the void, "simplicity and inner calm"), calm technology (Weiser, Case: inform without demanding attention), the paths of Japanese gardens (*miegakure*, hide and reveal: a bend in the path invites better than a sign) and Don Norman (doors that explain themselves; pleasant things also work better, because people at ease find their way).

## Direction — "editorial calm"

Warm cream paper, deep pine greens, one clay accent used sparingly. Serif headlines (Source Serif 4) over a friendly sans (Nunito); both draw Latvian and Cyrillic properly, so every language looks the same. Photography carries the weight; text sits directly on the page with generous, fluid spacing. Boxes are reserved for interactive groups. Motion is slow and quiet: the day starts with a drawn morning meadow on the home page and every page ends at dusk, over the same meadow. The home page has the one big moment: an empty plot that turns into a plan and then a garden while you scroll. Every other page opens under a branch that shows the season outside (blossom, leaves, gold, snow on rowan berries), its title arriving word by word, and adds one idea of its own (a growing stem, a mosaic, a photo that opens, a tree in four seasons); nothing competes with it. Small answers to the visitor are part of it too: a leaf grows in a form field that is filled in well, a flower where the meadow is touched.

## It shows how it works

A good door needs no "push" sign: a plate says push, a handle says pull (Don Norman, *The Design of Everyday Things*). The same here: what a thing does is said by its shape, always the same one, so visitors learn it once.

| Looks like | Does | Made with |
|---|---|---|
| Green, filled | The one thing this part of the page suggests | `ButtonLink` / `Button` |
| Round peach plate with an arrow (the handle) | The whole card, row or chapter opens a page. Warms up under the pointer or finger | `onward` / `onwardShown` |
| Outlined pill, one of them peach | A choice; the fill travels to the chosen one | `FilterOption`, `<TravellingLine isFilled />` |
| Underlined words | A smaller link | `TextLink` |
| Deeper cream with a line under it | You can write here | `Field*` |
| Plain dark text | Only for reading | `Text` |

Before adding something, blur your eyes: the first thing you still see should be the most important one on that screen, and there should be only one. Don't give a look from this table to something that does anything else.

## Alive, not animated

The site should feel like a garden: a little alive everywhere, never a show. Lean into this whenever you build or change something, and hold it to these questions:

1. **Would a garden do it?** Things grow, unfold, sway, settle, follow the light and the season. They don't bounce, flash, spin or slide in from the side.
2. **Does it answer something?** The best ones respond: to a touch, a well-filled field, the time of year, the scroll. Movement for its own sake is decoration, and one ambient movement on screen is enough. What sways or drifts together shares one wind (`utils/breeze`), so it counts as one.
3. **Is it quiet?** Small, slow (`motion.duration`, `easing.sway`), in the colours already on the page. If a hurried visitor could take it for dirt or a glitch, it is wrong.
4. **Does it stay out of the way?** Nothing waits for it: content is readable and clickable from the first moment. It plays once, not on every visit to the same page, and not after Back.
5. **Is it free?** Only `transform` and `opacity`, or a canvas through `useDrawing`; nothing at page start. With reduced motion the finished state is simply there.

Examples to learn from: the branch (`landscape/Branch`) that lets go of a little snow when it is stirred, leaves in form fields, the plant beside the contact form, the stem between the services, planting in the meadow, the tree in four seasons.

## Principles

1. **Say what a value is for.** Components use semantic roles (`color.text.muted`, `layout.section`), never palette values or raw numbers.
2. **Context, not variants.** Dark sections apply `theme.inverse`, and everything inside adapts. No component has an "on dark" prop.
3. **Fluid first.** Type and page rhythm scale smoothly between 360px and 1280px (`fluid(min, max)`), so breakpoints are only for real layout changes.
4. **One way to do each thing.** Primitives take plain props (`gap={4}`, `variant='secondary'`). Hover lives in `hover`. Focus is global. Icons come from one set.

## Files

| File | Role |
|---|---|
| `tokens.ts` | **Source of truth.** `palette` (raw scales) → `tokens` (semantic roles) → `themes` (colour overrides for a region). Also `fluid()`. |
| `vars.ts` | Turns tokens into CSS custom properties and typed references (`color.text.muted` → `var(--color-text-muted)`). |
| `mixins.ts` | `text.*`, `theme.*`, `hover`, `transition()`, `lineClamp()`, `icon()`, `leaf`, the motion mixins (`arrive`, `unveil`, `unfoldInView`…), `lineStop` (the current word of a row with a `<TravellingLine />`), `yielding` (a photo gives a little when pressed; built into `MediaFrame`), `visuallyHidden`, `clipToContainer`. |
| `fonts.ts` | The two typefaces: font files, the letters in each, size-matched stand-ins, and what to preload per language. |
| `media.ts` | `media.down(bp)` / `media.up(bp)` / `media.canHover` blocks and raw `media.query.*` strings for `matchMedia`. |
| `icons.ts` | The icon paths (24×24, 1.75 stroke), shared by `<Icon>` and the `icon()` mixin, and `LEAF_PATH`, the Brasika leaf. |
| `GlobalStyles.tsx` | One plain `<style>` that React keeps in the head (so it must stay flat CSS, without nesting). Declares the CSS variables on `:root`, reset, element defaults, the global focus ring, page and filter transitions (`::view-transition-*`). |
| `components/` | Primitives (below). |

Tokens are CSS variables, so there is no ThemeProvider: they work in server and client components alike, are inspectable in devtools, and can be re-pointed for a subtree (that's how themes work).

## Tokens

| Group | Use for | Examples |
|---|---|---|
| `color.bg` | Backgrounds | `canvas` (page), `field` (where the visitor writes), `surface` (panels), `sunken` (media placeholder), `glass` (sticky bar) |
| `color.text` | Text | `primary`, `strong` (headings), `muted` (leads), `subtle` (captions), `accent` (eyebrows), `link` |
| `color.border` | Lines | `subtle` (hairlines), `default` (controls), `strong` (hover, underlines), `control` (the line under a form field, 3:1 contrast) |
| `color.action` | Interactive fills | `primary`, `primaryHover`, `onPrimary`, `handle`, `handleHover` (the plate under an arrow, the chosen filter), `ghostHover`, `selected` |
| `color.accent` | Clay highlights | `default`, `soft` |
| `color.focus`, `color.feedback`, `color.overlay`, `color.gradient` | Focus ring, errors, scrims, `deep` brand band | |
| `color.garden` | The garden that grows out of a plan on the home page | Plain hex values, like `scene` |
| `color.branch` | The branch over the top of inner pages, one set per season | |
| `color.seasons` | The tree in four seasons on the About page | Plain hex values, like `scene` |
| `color.scene` | The drawn landscapes only (sky, hills, grass, flowers; `dusk*` for the evening) | Plain hex values: the canvas reads them from `tokens`, not from CSS variables |
| `space[n]` | Gaps and padding | 4px steps: `space[4]` = 1rem, `space[8]` = 2rem, up to `space[32]` |
| `layout` | Page rhythm (fluid) | `gutter`, `pageTop`, `pageBottom`, `section`, `navHeight`, container widths, `cardMin`, `heroMeadow` and `horizon` (height of the drawn scenes) |
| `radius` | Corners | `sm`, `md` (gallery), `lg` (media, panels), `pill` (buttons) |
| `shadow` | Elevation (layered, one light source) | `sm`, `md`, `lg`, `lift` (primary hover), `drawer` |
| `motion` | Timing | `duration.fast/base/slow/slower`, `duration.morph` (a photo growing into its page), `duration.arrival` (a page's opening words), `easing.standard/emphasized/out`, `easing.sway` (back and forth) |
| `z` | Stacking | `behind` (under the page's content), `raised` (local), `nav`, `overlay`, `skipLink` |
| `breakpoints` | Layout changes only | `sm` 640, `md` 768, `lg` 1024, `xl` 1280 — via `media` |

Translucent colours are `color-mix()` of a palette colour, so changing the palette updates them too.

## Themes

```tsx
const Footer = styled.footer`
  ${theme.inverse}
  background: ${color.gradient.deep};
`;
```

`theme.inverse` re-declares the colour variables for the element, so text, links, buttons, dividers and the focus ring inside render for a dark surface. Used by `Band` (home, About, client quote on a project) and the footer. Inside it `color.bg.canvas` is dark; for the light page colour use `tokens.color.bg.canvas`. To adjust the dark look, edit `themes.inverse` in `tokens.ts`.

## Typography roles

Use `<Text variant>` (or `${text.role}` inside a styled component). Sizes are fluid; no breakpoints needed. `measure` limits the line length to what suits the role.

| Variant | Element | Measure | Use |
|---|---|---|---|
| `display` | h1 | 17ch | Home hero only; also scales with the screen height |
| `headline` | h1 | 18ch | Page titles, closing calls to action |
| `title` | h2 | 22ch | Section titles, large quotes |
| `heading` | h2 | 26ch | Smaller headings, opening paragraph of long text |
| `subheading` | h3 | 34ch | Card titles, value names |
| `lead` | p | 58ch | Intro paragraph under a title (muted) |
| `prose` | p | 66ch | Long-form reading text |
| `body` | p | 64ch | Default copy |
| `small` | p | 64ch | Notes, footer meta |
| `label` | span | — | Buttons, form labels, nav |
| `eyebrow` | p | — | Small uppercase kicker above a heading (clay) |
| `caption` | span | 64ch | Errors, counters, image credits |

**Green leads somewhere, dark is for reading.** A title that is a link (or stands in a linked card) gets `tone='link'` and has the `onward` handle (mixins). Every other title keeps its default colour. Small labels over a list are `eyebrow` with `tone='subtle'`.

`tone` sets colour (`primary`, `strong`, `muted`, `subtle`, `accent`, `link`, `inherit`); each variant has a sensible default, and themes re-point them. `as` overrides the element; `align` and `measure` are optional.

```tsx
<Stack gap={4}>
  <Text variant='eyebrow'>Projekti</Text>
  <Text variant='headline' measure>Dārzi, kas jau aug</Text>
  <Text variant='lead' measure>…</Text>
</Stack>
```

## Components

All primitives take plain props (no `$` prefix); they never reach the DOM. Your own styled components use `$transient` props as usual.

| Component | Props | Notes |
|---|---|---|
| `Text` | `variant`, `tone`, `as`, `align`, `measure` | All text. |
| `ButtonLink` / `Button` | `variant` primary · secondary, `size` sm · md | One `primary` per view. Adapts to themes. |
| `TextLink` | `arrow` forward · back · none | Quiet links next to a button, "see all", back links. |
| `FilterOption` / `FilterCount` | `aria-pressed` | Outlined pill, filled when `aria-pressed`, with a small raised count. Group them in `<Inline role='group' aria-label=…>` with `lineRow` and `<TravellingLine isFilled />`. |
| `Icon` | `name`, `label` | Inline SVG, `1em`, current colour. Names: `arrowRight`, `arrowLeft`, `arrowUp`, `chevronLeft`, `chevronRight`, `close`, `menu`. |
| `IconButton` | `variant` outline · glass · ghost, `size` sm · md · lg | Holds an `<Icon>`. Always set `aria-label`. |
| `Page` | `flush` | Route `<main>` with page padding; children are spaced by `layout.section`. |
| `Container` | `size` narrow · content · wide | Max width + gutter. Every section starts with one. |
| `Stack` | `gap`, `align` | Vertical flow. Default building block. |
| `Inline` | `gap`, `align`, `justify`, `wrap` | Horizontal, wrapping rows. |
| `Grid` | `min`, `gap`, `rowGap` | Auto-fill grid; no breakpoints needed. |
| `Split` | `ratio`, `gap`, `align`, `stackBelow` | Two columns that stack on smaller screens. |
| `Surface` | `padding` | Raised panel — only for interactive groups. |
| `MediaFrame` | `ratio`, `radius` | Rounded image frame with loading tone; put `next/image fill` inside. |
| `Rule` / `Divider` | — | Short accent line / full hairline. |
| `Field`, `FieldLabel`, `FieldInput`, `FieldTextarea`, `FieldMeta`, `FieldError`, `FieldHint` | — | Form controls: a cream patch whose line thickens in focus and turns red with `aria-invalid`. |
| `FieldControl`, `FieldLeaf` | — | Wrap the control in `FieldControl` and add `FieldLeaf` once it is filled in well: a small leaf unfolds in its corner (decoration, hidden from screen readers). |
| `Reveal` | — | Fade-up on scroll (CSS scroll-driven, no JS, respects reduced motion). |
| `Portal` | — | Renders children at the end of `<body>`. **Every `position: fixed` overlay (dialog, drawer, floating button) must use it**: an ancestor with `transform`/animation (e.g. `Reveal`) would otherwise pin the overlay to that section instead of the screen. |

`gap` accepts a spacing step (`4`, `8`, …) or `'section'`.

## Mixins

| Mixin | Use |
|---|---|
| `text.role` | Full typographic style of a role on any element. |
| `theme.inverse` | Dark-surface colours for an element and its contents. |
| `` hover`…` `` | Hover styles only on devices that can hover (no sticky hover after a tap). For parent-hover selectors use `` media.canHover`…` ``. |
| `transition(props, duration?, easing?)` | Transition with motion tokens. `props` is a string or array. |
| `lineClamp(n)` | Truncate to `n` lines. |
| `frosted` | Frosted glass behind a translucent bar (`color.bg.glass`). |
| `throughWindow` | A photo drifts a little inside its `MediaFrame` while it crosses the screen (CSS scroll-driven). Used by cards and service photos. |
| `unveil` | A photo opens like a shutter as it scrolls in. |
| `arrive` | Entrance of a page's first words. Leave it out on a page put back by the Back button: use `Arrival`/`Words` from `components/page`, which do. |
| `onward` / `onwardShown` | The handle, for the `::after` of whatever opens a page. |
| `drawnLine` / `drawnLineShown` | A clay underline that draws itself (navigation). |
| `leaf` | The Brasika leaf in a pseudo-element, growing from its stem. With `unfoldInView` it unfolds while scrolling in, with `unfoldNow` right away. |
| `icon(name)` | Icon as a CSS mask in a pseudo-element (`&::after { ${icon('arrowRight')} }`). |
| `visuallyHidden` | Hide visually, keep for screen readers. |
| `clipToContainer` | `clip-path` that shows a full-width element at the width of `Container`. |

Focus needs no mixin: `GlobalStyles` draws one `:focus-visible` ring for everything, in the theme's focus colour.

## Rules

Enforced by ESLint outside this folder (`no-restricted-syntax` in `eslint.config.mjs`):

- No raw colours (`#…`, `rgb()`, `hsl()`), font sizes, font families, spacing (`margin`/`padding`/`gap` with units), z-indexes, or duration+easing pairs.
- Dimensions of a specific element (icon box, drawer width) may be raw; anything that expresses the system (colour, type, rhythm) may not.

## Changing the system

- **Tweak a value**: edit `tokens.ts`. Every usage updates.
- **Dark look**: edit `themes.inverse`. A new theme is a new key in `themes`; it becomes `theme.<name>`.
- **New role**: add a semantic token with a comment explaining its purpose, then use it. Prefer extending an existing group over creating a new one.
- **New icon**: add a 24×24 stroke path to `icons.ts`.
- **New primitive**: add it to `components/` (plain props via `styleProps`), export it from `index.ts`, add it to this README and to `app/design-system/page.tsx`.
- After visual changes: check `/design-system`, the affected pages at 1280px and 375px, and run `npx jest -u` for intended snapshot changes.
