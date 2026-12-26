# Design system

Everything visual in the site comes from here. Import from `@/design-system`:

```tsx
import { Text, ButtonLink, Stack, color, space, media } from '@/design-system';
```

Live reference (dev only): **http://localhost:4000/design-system**

## What it should feel like

**The quiet joy of stepping into a garden that was waiting for you.** Warm, at ease, alive, a little enchanted; it invites and never pushes. The site is a first taste of the garden, and that feeling runs through every element like a vine. What that means for light, edges, space, time and words, what was tried and rejected, and the questions to ask before calling something done: [`docs/feel.md`](../../docs/feel.md). Read it before any visual work. Where it and this file disagree, it wins.

## Direction — "editorial calm"

Warm cream paper, deep pine greens, one clay accent used sparingly. Serif headlines (Source Serif 4) over a friendly sans (Nunito); both draw Latvian and Cyrillic properly, so every language looks the same. Photography carries the weight; text sits directly on the page with generous, fluid spacing. Boxes are reserved for interactive groups. Motion is slow and quiet: the day starts with a drawn morning meadow on the home page and every page ends at dusk, over the same meadow. The home page has the one big moment: an empty plot that turns into a plan and then a garden while you scroll. Every other page opens under a branch that shows the season outside (blossom, leaves, gold, snow on rowan berries), its title arriving word by word, and adds one idea of its own (a growing stem, a mosaic, a photo that opens, a tree in four seasons); nothing competes with it. Small answers to the visitor are part of it too: a leaf grows in a form field that is filled in well, a flower where the meadow is touched.

## It shows how it works

A good door needs no "push" sign: a plate says push, a handle says pull (Don Norman, *The Design of Everyday Things*). The same here: what a thing does is said by its shape, always the same one, so visitors learn it once.

| Looks like | Does | Made with |
|---|---|---|
| Green, filled | The one thing this part of the page suggests. There is no second kind of button | `ButtonLink` / `Button` |
| Round peach plate with an arrow (the handle) | The whole card, row or chapter opens a page. Warms up under the pointer or finger | `onward` / `onwardShown` |
| A title with a fine clay line under it | Says the same in the words themselves: this title opens a page. A pointer draws the line by passing over; a finger can't pass over anything, so on phones it is there by itself | `titleLine` / `titleLineShown` |
| Outlined pill, one of them peach | A choice; the fill travels to the chosen one | `FilterOption`, `<TravellingLine isFilled />` |
| Underlined words | A smaller link, or something small to do right here | `TextLink`, `TextButton`; `wordLink` among other words |
| Underlined words with a small arrow pointing up and out | Another site, in a tab of its own | `TextLink arrow='out'`; `wordLinkOut` |
| Deeper cream with a line under it | You can write here | `Field*` |
| Plain dark text | Only for reading | `Text` |

And every one of them answers, softly and at once: a pointer over it, and a finger on it. A phone has no pointer, so the finger's answer is the only one there. The `hover` mixin gives both.

Before adding something, blur your eyes: the first thing you still see should be the most important one on that screen, and there should be only one. Don't give a look from this table to something that does anything else.

## Alive, not animated

The site should feel like a garden: a little alive everywhere, never a show. Lean into this whenever you build or change something, and hold it to these questions:

1. **Would a garden do it?** Things grow, unfold, sway, settle, follow the light and the season. They don't bounce, flash, spin or slide in from the side.
2. **Does it answer something?** The best ones respond: to a touch, a well-filled field, the time of year, the scroll. Movement for its own sake is decoration, and one ambient movement on screen is enough. What sways or drifts together shares one wind (`drawing/breeze`), so it counts as one.
3. **Is it quiet?** Small, slow (`motion.duration`, `easing.sway`), in the colours already on the page. If a hurried visitor could take it for dirt or a glitch, it is wrong.
4. **Can it be seen?** What grows at the lower edge of the screen grows under a thumb, before anybody looks. Small things may wait until they are clear of it (`comingUp`, `Unfolding`). Large ones may not: a card, a photo or a drawing that comes late leaves a hole in the page, so they begin at the first glimpse and are clear by a fifth of the screen. Nothing on the first screen of a page waits for a scroll to be readable.
5. **Does it stay out of the way?** Nothing waits for it: content is readable and clickable from the first moment. It plays once, not on every visit to the same page, and not after Back.
6. **Is it free?** Only `transform` and `opacity`, or a canvas through `useDrawing`; nothing at page start. With reduced motion the finished state is simply there.

Growth keeps one pace: measure it along the line that grows, not by the height of the page, or the flat parts shoot across (`src/lib/vine.ts`).

Examples to learn from: the branch (`landscape/Branch`) that lets go of a little snow when it is stirred, leaves in form fields, the plant beside the contact form, the stem between the services, planting in the meadow, the tree in four seasons.

## Principles

1. **Say what a value is for.** Components use semantic roles (`color.text.muted`, `layout.section`), never palette values or raw numbers.
2. **Context, not variants.** Dark sections apply `theme.inverse`, and everything inside adapts. No component has an "on dark" prop.
3. **Fluid first.** Type and page rhythm scale smoothly between 360px and 1280px (`fluid(min, max)`), so breakpoints are only for real layout changes.
4. **One way to do each thing.** Primitives take plain props (`gap='close'`, `size='sm'`). How a thing answers a pointer or a finger lives in `hover`. Focus is global. Icons come from one set.

## Files

| File | Role |
|---|---|
| `tokens.ts` | **Source of truth.** `palette` (raw scales) → `tokens` (semantic roles) → `themes` (colour overrides for a region). Also `fluid()`. |
| `paint.ts` | What the drawings are painted with, from the same `palette`. A canvas can't read CSS variables. |
| `vars.ts` | Turns tokens into CSS custom properties and typed references (`color.text.muted` → `var(--color-text-muted)`). |
| `mixins.ts` | `text.*`, `theme.*`, `hover`, `transition()`, `lineClamp()`, `icon()`, `leaf`, the motion mixins (`arrive`, `unveil`, `unfoldOnce`…), `lineStop` (the current word of a row with a `<TravellingLine />`), `yielding` (a photo gives a little when pressed; built into `MediaFrame`), `visuallyHidden`, `easyToHit` (a small link answers a finger beside it; built into `TextLink`), `wordLink` and `wordLinkOut` (a link inside a sentence), `clipToContainer`. |
| `fonts.ts` | The two typefaces: font files, the letters in each, size-matched stand-ins, and what to preload per language. |
| `media.ts` | `media.down(bp)` / `media.up(bp)` / `media.canHover` / `media.wantsMotion` blocks, raw `media.query.*` strings, and `wantsStill()` for scripts: does the visitor want less motion? |
| `icons.ts` | The icon paths (24×24, 1.75 stroke), shared by `<Icon>` and the `icon()` mixin, and `LEAF_PATH`, the Brasika leaf. |
| `GlobalStyles.tsx` | One plain `<style>` that React keeps in the head (so it must stay flat CSS, without nesting). Declares the CSS variables on `:root`, reset, element defaults, the global focus ring, page and filter transitions (`::view-transition-*`). |
| `components/` | Primitives (below). |

Tokens are CSS variables, so there is no ThemeProvider: they work in server and client components alike, are inspectable in devtools, and can be re-pointed for a subtree (that's how themes work).

## Tokens

| Group | Use for | Examples |
|---|---|---|
| `color.bg` | Backgrounds | `canvas` (page), `field` (where the visitor writes), `surface` (panels), `sunken` (media placeholder), `glass` (sticky bar) |
| `color.text` | Text | `primary`, `strong` (headings), `muted` (leads), `subtle` (small print), `accent` (eyebrows), `link` |
| `color.border` | Lines | `subtle` (hairlines), `default` (controls), `strong` (hover, underlines), `control` (the line under a form field, 3:1 contrast) |
| `color.action` | Interactive fills | `primary`, `primaryHover`, `onPrimary`, `handle`, `handleHover` (the plate under an arrow, the chosen filter), `ghostHover`, `selected` |
| `color.accent` | Clay highlights | `default`, `soft` |
| `color.focus`, `color.feedback`, `color.overlay`, `color.gradient` | Focus ring, errors, scrims, `deep` brand band | |
| `color.branch` | The branch, one set per season (hidden for now) | |
| `color.scene` | The drawn landscapes only (sky, hills, grass, flowers; `dusk*` for the evening) | Plain hex values: the canvas reads them from `tokens`, not from CSS variables |
| `paint` | One set for each drawing: `garden`, `planting`, `craft`, `seasons`, and `day` for the light behind the walk on the projects page | Plain hex values from `paint.ts`. There are no CSS variables of them: nothing but the drawings needs them |
| `distance` | The room between things (see below) | `same`, `close`, `next`, `apart`, and `layout.section` as the last step |
| `space[n]` | The inside of one element: padding, insets | 4px steps: `space[4]` = 1rem, `space[8]` = 2rem, up to `space[32]` |
| `layout` | Page rhythm (fluid) | `gutter`, `pageTop`, `pageBottom`, `section`, `navHeight`, container widths, `cardMin`, `heroMeadow` and `horizon` (height of the drawn scenes) |
| `radius` | Corners | `sm`, `md` (gallery), `lg` (media, panels), `pill` (buttons) |
| `shadow` | Elevation (layered, one light source) | `sm`, `md`, `lift` (primary hover), `drawer` |
| `motion` | Timing | `duration.fast/base/slow/slower`, `duration.morph` (cards gliding to new places in a filtered list), `duration.portal` (one page dissolving into another around a photo), `duration.arrival` (a page's opening words), `duration.growth` (the stem in the phone menu, the plant beside the form), `easing.standard/emphasized/out`, `easing.settle` (words that arrive: no sudden start), `easing.glide` (something large that carries the eye along), `easing.sway` (back and forth), `reach` (how far up the screen things appear while scrolling, for `comingUp`) |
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

`theme.inverse` re-declares the colour variables for the element, so text, links, buttons, dividers and the focus ring inside render for a dark surface. Used by `Band` (home, About) and the footer. Inside it `color.bg.canvas` is dark; for the light page colour use `tokens.color.bg.canvas`. To adjust the dark look, edit `themes.inverse` in `tokens.ts`.

## Distances

How far things stand from each other tells the visitor how much they have to do with each other, before a word is read. There are five answers, each about twice the one before. Don't ask "how many pixels look good here" but "what are these two to each other".

| Distance | The two are | For example |
|---|---|---|
| `same` 8px | parts of one thing | a project and its date, a step and its sentence, the links of one list |
| `close` 16px | together | the small line over a title, a photo and its name, paragraphs, points of a list |
| `next` 28–32px | one leading to the other | a title and what it says, the words and their button, a list and the way to more |
| `apart` 44–64px | side by side | a section's title and what it shows, neighbours in a row, two thoughts |
| `section` 76–128px | different subjects | the sections of a page, one project after another on the walk |

The room above something is never smaller than the room between it and its own content.

## Typography roles

Use `<Text variant>` (or `${text.role}` inside a styled component). Sizes are fluid; no breakpoints needed. `measure` limits the line length to what suits the role.

| Variant | Element | Measure | Use |
|---|---|---|---|
| `display` | h1 | 17ch | Home hero only; also scales with the screen height |
| `headline` | h1 | 18ch | Page titles, closing calls to action |
| `title` | h2 | 22ch | Section titles |
| `heading` | h2 | 26ch | A part of a section: a season, a step |
| `subheading` | h3 | 34ch | Card titles, value names |
| `voice` | p | 38ch | What we say in our own voice: the sentence a story opens with, a client's words. Serif with air between the lines, never a heading |
| `lead` | p | 48ch | The first words after a page's title, in lines of even length (muted) |
| `body` | p | 62ch | Everything else that is read |
| `small` | p | 64ch | On the side: dates, hours, hints, errors under a field |
| `label` | span | — | What can be pressed or filled in |
| `eyebrow` | p | — | Small uppercase kicker above a heading (clay) |

Two weights: `regular` for what is read, `semibold` for what can be pressed and for the small lines over titles. Headings speak through size and room, never through weight. No two sizes are so alike that the difference looks like a mistake; before adding one, find out which of these it is.

**Green leads somewhere, dark is for reading.** A title that is a link (or stands in a linked card) gets `tone='link'`, the `onward` handle and the `titleLine` (mixins). Every other title keeps its default colour. Small labels over a list are `eyebrow` with `tone='subtle'`.

`tone` sets colour (`primary`, `strong`, `muted`, `subtle`, `accent`, `link`, `inherit`); each variant has a sensible default, and themes re-point them. `as` overrides the element; `align` and `measure` are optional.

```tsx
<Stack gap='next'>
  <Stack>
    <Text variant='eyebrow'>Projekti</Text>
    <Text variant='headline' measure>Dārzi, kas jau aug</Text>
  </Stack>
  <Text variant='lead' measure>…</Text>
</Stack>
```

## Components

All primitives take plain props (no `$` prefix); they never reach the DOM. Your own styled components use `$transient` props as usual.

| Component | Props | Notes |
|---|---|---|
| `Text` | `variant`, `tone`, `as`, `align`, `measure` | All text. |
| `ButtonLink` / `Button` | `size` sm · md | One per view. Adapts to themes. |
| `TextLink` | `arrow` forward · back · out · none | Quiet links next to a button, "see all", back links. `out` opens another site in a tab of its own (say so for screen readers too, as on the contact page). |
| `TextButton` | | The same look for something small that happens on this page. |
| `FilterOption` / `FilterCount` | `aria-pressed` | Outlined pill, filled when `aria-pressed`, with a small raised count. Group them in `<Inline role='group' aria-label=…>` with `lineRow` and `<TravellingLine isFilled />`, and move the fill with `travel` (`components/projects/filterMovement`). |
| `Icon` | `name`, `label` | Inline SVG, `1em`, current colour. Names: `arrowRight`, `arrowLeft`, `arrowUp`, `arrowOut`, `chevronLeft`, `chevronRight`, `close`, `menu`. |
| `IconButton` | `variant` outline · glass · ghost, `size` sm · md · lg | Holds an `<Icon>`. Always set `aria-label`. `sm` looks small and is as large as a thumb to press. |
| `Page` | `flush` | Route `<main>` with page padding; children are spaced by `layout.section`. |
| `Container` | `size` narrow · content · wide | Max width + gutter. Every section starts with one. |
| `Stack` | `gap`, `align` | Vertical flow. Default building block. |
| `Inline` | `gap`, `align`, `justify`, `wrap` | Horizontal, wrapping rows. |
| `Grid` | `min`, `gap`, `rowGap` | Auto-fill grid; no breakpoints needed. |
| `Split` | `ratio`, `gap`, `stackedGap`, `align`, `stackBelow` | Two columns that stack on smaller screens. |
| `Surface` | `padding` | Raised panel — only for interactive groups. |
| `MediaFrame` | `ratio`, `radius` | Rounded image frame with loading tone; put `next/image fill` inside. |
| `Rule` / `Divider` | — | Short accent line / full hairline. |
| `Field`, `FieldInput`, `FieldTextarea`, `FieldMeta`, `FieldLabel`, `FieldError`, `FieldHint`, `fieldPlaceholder()` | — | Form controls: a cream patch whose line thickens in focus and turns clay with `aria-invalid` (never red: nothing on the site scolds). An empty field says its name itself, as its placeholder. Once something is written there, `FieldLabel` says it under the line, like the label beside a plant; an error, which names the field too, takes its place. A `required` field has an asterisk after its name in both places (`fieldPlaceholder(name, required)` in the field, by itself under the line). Both stand in `FieldMeta`, which always keeps their row free: nothing moves. |
| `FieldControl`, `FieldLeaf` | — | Wrap the control in `FieldControl` and add `FieldLeaf` once it is filled in well: a small leaf unfolds in its corner (decoration, hidden from screen readers). |
| `Reveal` | — | Content dawns as it comes up the screen (CSS scroll-driven, no JS, respects reduced motion). Not for what stands at the lower edge of a page's first screen: it would rest there half faded. |
| `Portal` | — | Renders children at the end of `<body>`. **Everything that lies over the page (dialog, drawer, floating button) must use it**: an ancestor with `transform`/animation (e.g. `Reveal`) would otherwise pin the overlay to that section instead of the screen. |
| `WholeScreen` | those of a `div` | Lies over the whole screen (menu, photo viewer), in a `Portal` of its own. Never `position: fixed`: Safari on iPhones cuts that off at its address bar and fills the strip behind the bar with one colour. This is a part of the page that is held on the screen. Whatever should go on behind the bar and under the clock reaches out with `inset-block: calc(-1 * var(--beyond-screen))` (0 in every other browser). Touches go through it: what is to be touched says `pointer-events: auto`. Scripts use `openSheet(zIndex)`: that one lies in the shell (`SHELL_ID`, `Layout`), so it can also lie under the top bar. |
| `ScreenTop` | `colour` | Last thing in a `WholeScreen`: the colour under the clock, where at the top of a page nothing can lie. Never along the lower edge, or the strip behind the address bar turns solid. `architecture.test.ts` asks for both. |

`gap` accepts a distance: `same`, `close`, `next`, `apart` or `section`. TypeScript refuses anything else.

## Mixins

| Mixin | Use |
|---|---|
| `text.role` | Full typographic style of a role on any element. |
| `theme.inverse` | Dark-surface colours for an element and its contents. |
| `` hover`…` `` | How a thing answers: a pointer over it (only on devices that have one, so nothing stays stuck after a tap) and a finger on it, almost at once and leaving slowly, so that a short tap is seen. For parent-hover selectors use `` media.canHover`…` `` and an `a:active &` beside it. |
| `transition(props, duration?, easing?)` | Transition with motion tokens. `props` is a string or array. |
| `lineClamp(n)` | Truncate to `n` lines. |
| `frosted` | Frosted glass behind a translucent bar (`color.bg.glass`). `--over` (0 to 1) on the element says how much of it is there. |
| `followScroll(keyframes, timeline, range?)` | Ties an animation to the scroll instead of to time: `scroll(root)`, `view()` or a named timeline. Asks by itself whether the browser can and whether the visitor wants motion. |
| `comingUp(keyframes, reach)` | Ties an animation to an element's way up the screen, at one of the heights in `motion.reach` (`content`, `photo`, `stone`). Use it for everything that appears while scrolling instead of an `animation-range` of your own. |
| `throughWindow` | A photo drifts a little inside its `MediaFrame` while it crosses the screen (CSS scroll-driven). Used by cards and service photos. |
| `mist` / `mistCleared` | The thin mist over photos on the way to something else (`isSoft` on `Photo`). It clears under the pointer, the finger and keyboard focus; use `mistCleared` when something outside the photo's link should clear it too. |
| `unveil` | A photo opens like a shutter as it scrolls in. |
| `arrive` | Entrance of a page's first words. Leave it out on a page put back by the Back button: use `Arrival`/`Words` from `components/page`, which do. |
| `onward` / `onwardShown` | The handle, for the `::after` of whatever opens a page. In a place of its own beside the title (a grid or flex cell). |
| `onwardAfterText` with `onwardRoom` | The handle right after the last word of a title. It can't fall to a line of its own: the block (`onwardRoom`) keeps the room for it. |
| `fitWords(role, room)` | Type of a role that gets smaller where the room left for the words is too narrow for the widest one, so words stay whole. `room` is in `cqi`; take off what stands beside the words (`ONWARD_ROOM` for the handle). Needs a size container and `--widest-word` (`widestWord` in `src/lib/wordWidth.ts`). Prefer it to `hyphens: auto` for titles. |
| `drawnLine` / `drawnLineShown` | A clay line that draws itself under a single word or number (navigation, phone and e-mail). |
| `titleLine` / `titleLineShown` | The same under a title that opens a page. It may take two lines, so it stays close to its own words, with gaps where letters reach below it. Where nothing can hover (`media.noHover`) it needs no `titleLineShown`: the line is there by itself. Put a short list in `<Unfolding points='h3'>` (or `h2`, whatever its titles are) and it draws itself once, when the visitor comes to the title. On the page with all projects the lines are simply there: fifteen drawing themselves would be a show. |
| `leaf` | The Brasika leaf in a pseudo-element, growing from its stem. With `unfoldOnce` it unfolds when the visitor scrolls to it, never on a page that has only just opened, and stays open (the list stands in `Unfolding`, `components/page`), with `unfoldNow` right away. |
| `icon(name)` | Icon as a CSS mask in a pseudo-element (`&::after { ${icon('arrowRight')} }`). |
| `visuallyHidden` | Hide visually, keep for screen readers. |
| `clipToContainer` | `clip-path` that shows a full-width element at the width of `Container`. |

Focus needs no mixin: `GlobalStyles` draws one `:focus-visible` ring for everything, in the theme's focus colour.

## Rules

Enforced by ESLint outside this folder (`no-restricted-syntax` in `eslint.config.mjs`):

- No raw colours (`#…`, `rgb()`, `hsl()`), font sizes, font families, spacing (`margin`/`padding`/`gap` with units), z-indexes, or duration+easing pairs.
- Dimensions of a specific element (icon box, drawer width) may be raw; anything that expresses the system (colour, type, rhythm) may not.

Not enforced, but just as firm: don't cut titles (`lineClamp`) and don't split their words, real titles are longer than today's. `npm run layout -- --long` shows how a place copes with them.

## Changing the system

- **Tweak a value**: edit `tokens.ts`. Every usage updates.
- **Dark look**: edit `themes.inverse`. A new theme is a new key in `themes`; it becomes `theme.<name>`.
- **New role**: add a semantic token with a comment explaining its purpose, then use it. Prefer extending an existing group over creating a new one.
- **New icon**: add a 24×24 stroke path to `icons.ts`.
- **New primitive**: add it to `components/` (plain props via `styleProps`), export it from `index.ts`, add it to this README and to `app/design-system/page.tsx`.
- After visual changes: check `/design-system`, the affected pages at 1280px and 375px, and run `npx jest -u` for intended snapshot changes.
