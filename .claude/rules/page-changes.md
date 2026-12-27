---
paths:
  - "src/utils/pageChange/**"
  - "src/utils/{pageWalk,shownPhotos,scrollToTop,evening,iosPart,linkPress,moveFocus}.ts"
  - "src/design-system/{GlobalStyles.tsx,portal.ts}"
  - "src/components/page/{Photo,PhotoMorph,Unfolding,Arrival,Words}.tsx"
  - "src/components/gallery/**"
  - "src/components/projects/**"
  - "src/components/cards/**"
  - "src/components/navigation/**"
  - "src/components/meadow/planted.ts"
---

# From one page to another, and Back

A pull request that changes any of this waits for the review thread (`AGENTS.md`, "Pull requests"). Try it on the iPhone when the owner offers it: `scripts/iphone/tries/back.mjs`.

## What is where

In `src/utils/pageChange/`, each using only what stands above it:

| File | Its job |
|---|---|
| `pagePlace.ts` | Where on a page somebody is, as what stands there, and how to find it again |
| `pageReturn.ts` | Back and Forward: remembers the places, puts the page back and holds it there, tells everybody else that it is a return or a new visit |
| `photoPlace.ts` | Where a photo is on the screen, and the way from one place to another in numbers |
| `photoSheet.ts` | A photo on a sheet above the pages: laid there, moved, brought home on the way back |
| `pageSheet.ts` | The way into a project on iPhones, which move the pages themselves. Only they fetch it |
| `photoTravel.ts` | Decides which of these ways a photo takes, from the press on a link to the page being there |

The styles of the way into a project are in `src/design-system/portal.ts`; those for a page that is held or put back are in `GlobalStyles`. Components take part through `PhotoMorph`, and whoever asks about a pressed link asks `src/utils/linkPress.ts`.

`pageReturn.ts` is one file on purpose (looked at on 27 December 2026): settling ends the hold, holding begins a new settling, and a press ends both together with the return. In files of their own they would change each other's values.

## Back and Forward

They must show a page in the place it was left, from the first frame. `pageReturn.ts` also remembers the place, because the browser scrolls before a page that has to be fetched again is there.

- No `scroll-behavior: smooth`: use `scrollToTop`.
- Every entrance skips itself when `isReturningVisit()`.
- Content photos go through `Photo`. Only those that were on screen before are asked for at once (`wasShown`): a long list must not fetch the rest.
- A page put back after a flick is held until the glide is over (`data-held`). One that Safari takes out of its cache after a whole new page is kept from jumping to its top (`returnFromCache`).
- Places are kept as what stood there, not only as pixels (`pagePlace.ts`).
- A new entry in the history for the same page must carry its `visit` (see `useHistoryEntry` in `gallery/`).
- Changing the language counts as the same page (`keepPage`).

## What lasts for one visit

What a visitor has made of a page (planted flowers, leaves and title lines that opened for them) doesn't outlast the visit: it begins anew on every page, also after Back (`onNewVisit`). Only the evening (`evening.ts`) goes on from page to page (the owner, 27 December 2026). A message begun in the contact form is the visitor's own words and is kept.

## The way into a project

It is in `photoTravel.ts` and `portal.ts`; the comments at their tops explain it.

- `PhotoMorph` names (`project-<slug>`) may appear once per page.
- `header`, `menu` and `filter` are view transition names of the header, the phone menu and the project filter (rules in `GlobalStyles`); don't reuse them.
- While a view transition runs, a pointer doesn't find what moves in it (`<html>` gets the press if that is the whole page): `photoTravel` gives the press to the link under it and ends the transition once the next page is ready.
- React hides everything around a shared photo in a view transition unless `<html>` has a `view-transition-name` of its own in its `style`; without that the page around the photo is cut in one frame.
- iPhones go another way, because Safari ends view transitions at its address bar: see `.claude/rules/over-the-page.md`.

## Moving the page or the focus from code

- A script that walks the page up over many frames says so with `beginWalk` and `endWalk` (`src/utils/pageWalk.ts`), or the bar at the top takes it for a visitor who turned round.
- Move the focus with `moveFocus` (`src/utils`), or iPhones draw a focus ring after a tap.
