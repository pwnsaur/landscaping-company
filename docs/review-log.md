# Review log

What each review covered and what became of its findings. The rules are in [`review.md`](review.md).

The full reports, with the evidence and the suggested fixes, are private documents in the review thread. Here every finding has one line, in plain words, and its state. Findings that could be used against the site before they are fixed are listed by number only.

## Reviews

| Review | Date | Kind | Commit on `dev` | P0 | P1 | P2 | P3 | Q |
|---|---|---|---|---|---|---|---|---|
| R1 | 2026-12-25 | Full | `ac45745`; findings checked again on `fe2dc2b` | 0 | 1 | 7 | 19 | 6 |
| R2 | 2026-12-25 | Focused: the code itself | `863c8d5`; everything run again on `d745817` | 0 | 0 | 4 | 12 | 4 |
| R3 | 2026-12-25 | Focused: does each thing show what it does | `99fed50`; everything looked at again on `151c71c` | 0 | 0 | 3 | 5 | 0 |

Of R1's findings, two P2 and one question were already settled by another thread before the report went out (R1-05, R1-06, R1-31). They stay in the list as closed, so nobody raises them again.

R2 looked only at the code: how it is built, written and tested, and what it costs to run. It read every source file and measured a production build. It did not check whether R1's fixes closed their findings.

R3 walked every kind of page on a phone width, on the owner's iPhone with real touches and on a desktop, and asked of every link, button and field: what tells a visitor that it can be pressed, and what answers when they do. It did not check R1's fixes either.

The next follow-up starts from R1's commit, `ac45745`: pull requests 82 to 95 are still to be looked at as a visitor would, and the lines marked `fixed in` below are still to be checked and closed.

## Findings

Newest review first. States: `open`, `fixed in #n`, `closed (R<n>)`, `disputed`, `declined`, `held back`.

A thread that fixes a finding changes its state here in the same pull request.

| Finding | Rank | Side | What | State |
|---|---|---|---|---|
| R3-01 | P2 | Feel | On a phone the small links give no answer to a finger: underlined links, pages in the footer, the languages, the logo, the phone number and the e-mail address (104 of 167 things). Tried on the iPhone: Safari counts them as pressed, and nothing looks different until the page changes 0.2 s later | fixed in #101 |
| R3-02 | P2 | Clarity | The four steps beside the garden on the home page look like a list that opens where it is pressed (one open, three closed), and pressing a name does nothing | fixed in #104 |
| R3-03 | P2 | Clarity | On a project's page the four photos open in the viewer and the large cover does not, and on a phone nothing tells them apart. The first press teaches that photos don't open | fixed in #103 |
| R3-04 | P3 | Forms | After a missed field the line "look at the marked fields" stays above the button when every field is filled in well, until the next press on Send | fixed in #102 |
| R3-05 | P3 | Forms | The Return key in a one-line field sends the form: three "still missing" lines for fields the visitor has not reached yet | fixed in #102 |
| R3-06 | P3 | Clarity | The outlined pill has three jobs: a choice in the filter, "Kontakti" in the desktop top bar (a page) and "Rakstīt vēlreiz" (a button). The design system gives it one | fixed in #101 |
| R3-07 | P3 | Clarity | The phone number and the e-mail address are 29 px high to press, the cross that drops a message's topic 32, the two links under the form 19; guides ask for about 44 | fixed in #101 |
| R3-08 | P3 | Clarity | Three links open another site in a new tab without saying so: the address (Google Maps) and the two links under the form | fixed in #101 |
| R2-01 | P2 | Tests | Tests run 46% of the code and the least where a slip is likeliest (drawings 0 to 26%, gestures of the photo viewer 27%). The coverage report says 80% because it leaves out files no test loads. Six snapshots are re-made in more than a quarter of all commits. Nothing in CI opens a browser | fixed in #105 |
| R2-02 | P2 | Speed | The About page holds 125 MB of canvas on a laptop: twelve copies of the tree, each as large as its whole canvas. No canvas has an upper limit (the home page is 121 MB on a large screen) and none gives memory back when the page is left | fixed in #106 |
| R2-03 | P2 | Code | The drawings have outgrown their shape: single functions of 583, 310, 248 and 197 lines, the garden's timings written inline in 35 places, and the same small helpers (clamp, smooth step, ease out, curves) written three to five times, not always alike | fixed in #107 |
| R2-04 | P2 | Code | Gaps in the design system that each component fills by hand: a way on (4 places), an animation that follows the scroll (7 files), "less motion?" asked from script (9 ways). A token named for the page titles also times the plant beside the form | fixed in #108, except the way on: only two of the four places are alike, and their parts are shared already |
| R2-05 | P3 | Speed | Every page declares 328 custom properties (13 KB). 111 are paint for the canvases that no style ever reads | fixed in #108 |
| R2-06 | P3 | Speed | The home page carries 256 style tags, 55 KB of it said more than once: a styled element drawn on the server brings its tag for every copy | fixed in #108 (92 tags on the home page now, 19 KB said more than once) |
| R2-07 | P3 | Speed | A press on a link that opens no page (e-mail, phone, another site) keeps the page busy for ten seconds: 60 frames, 960 positions and 480 computed styles a second | fixed in #111: only a link to another page of the site is watched, and only until that page is there. In between every frame counts: the photo may still move when it is pressed |
| R2-08 | P3 | Code | TypeScript and lint are a notch below what the code assumes: `noUncheckedIndexedAccess` is off (19 places to fix), lint knows no types (6 promises nobody waits for), one React rule is off for the whole project | fixed in #105 |
| R2-09 | P3 | Tests | Tests load the real `.env.local`, though CI shows nothing needs it. The types say every variable is always there, and 8 files check by hand | fixed in #105 |
| R2-10 | P3 | Code | Script and styles agree on about twenty names only by spelling (`data-portal`, `data-held`, `--beside-bar`, `--garden-held` and others). A rename on one side fails without a word | fixed in #109: a test compares both sides |
| R2-11 | P3 | Code | The layers beside the main line form a ring that the architecture test allows, `lib` and `utils` have no stated difference, and shared gesture maths lives in the photo viewer's folder | fixed in #109. `components` still has no rule of its own inside |
| R2-12 | P3 | Code | Three modules keep their state in module variables and listen from the moment they are imported (`pageReturn`, `photoTravel`, `moveFocus`), where the top bar and the menu show a pattern that is easier to test | disputed: `pageReturn` has to listen before anything else does, or it hears `popstate` too late, and one page has one history. It is the best tested file in the code, and Back was mended three times already |
| R2-13 | P3 | Speed | `ServiceChapters` is a client component without needing to be, so the texts of all services are sent twice | disputed: tried and weighed. As a server component every chapter brings its style tags again: 176 KB of HTML instead of 125, for 5 KB less script, and nothing saved on the way. The reason is written beside it |
| R2-14 | P3 | Code | The main pages are listed in four places | fixed in #109 |
| R2-15 | P3 | Code | The new mail route's main function is the most tangled in the code (89 lines, 23 branches). One more detail is held back: it is in the review thread | fixed in #111 |
| R2-16 | P3 | Code | Thirteen small things, listed in the report: a cache that misses for three forest edges, an unused canvas in winter, a frame limit that stutters at 100 Hz, leftovers and pins | fixed in #105, #106 and #111. These stay: `/design-system` in three languages and the measuring of `SeasonTree` cost nothing that can be felt, GitHub's own actions are pinned by version, the live address is only where `npm run warm` starts without another, `clearTag` is what the Next.js guide says to call, the menu's `appear` differs on purpose, and the arrow of the handle waits for the first dark section that needs one |
| R2-17 | Q | How the work is done | The README changes in 90 of the last 126 commits and is 74 KB: keep the date and one line of status, and let the history tell the rest? | fixed in #112: the owner said yes. What only the owner can do stands under "Before launch" |
| R2-18 | Q | Code | styled-components is in maintenance mode: stay for good, or note a move to plain CSS files for later? | declined |
| R2-19 | Q | How the work is done | About 60 pull requests in two days, checked by a machine: should changes to drawings, gestures and Back wait for a second look? | fixed in #112: the owner said yes. The rule is in `AGENTS.md`, "Pull requests" |
| R2-20 | Q | Code | An eighth of the code is home-made machinery (photo viewer, menu and bar, Back, the travelling photo). Keep all of it, or let the browser's own `<dialog>` take over two parts? | declined |
| R1-01 | P1 | Forms | Without the page's scripts, Send reloads the page with the visitor's words in the address and sends nothing | fixed in #93 |
| R1-02 | P2 | Forms | The form waits forever when reCAPTCHA never becomes ready | fixed in #93 |
| R1-03 | P2 | Forms | A real visitor whom reCAPTCHA scores low is turned away, with no other way through the form | fixed in #93 |
| R1-04 | P2 | Speed | Every unknown address is built anew on each request instead of being stored like other pages | fixed in #93 |
| R1-05 | P2 | How the work is done | `master` and `dev` were not protected on GitHub. Set right while the review ran: a ruleset now asks for a pull request with a green check | closed (R1) |
| R1-06 | P2 | Security | Secret scanning, push protection and Dependabot alerts were off. Set right while the review ran: all three are on | closed (R1) |
| R1-07 | P2 | Speed | The home page is 0.3 KB under its weight limit, and CI neither builds nor weighs. The step on GitHub starts once its two secrets are set; the home page now weighs 50 KB. | fixed in #93 |
| R1-08 | P2 | Search | Titles of the main pages ("Projekti \| Brasika") don't say what Brasika does or where | fixed in #93 |
| R1-09 | P3 | Bugs | On New Year's night the year in the footer differs between the built page and the browser, and the page is drawn again | fixed in #93 |
| R1-10 | P3 | Accessibility | "Visi projekti" on the home page gets the keyboard focus while it is still invisible | fixed in #93 |
| R1-11 | P3 | Accessibility | The counts in the project filter have 4.2:1 contrast (4.5 needed) | fixed in #93 |
| R1-12 | P3 | Accessibility | Once the form is sent, the thank-you is an `h3` with no `h2` above it | fixed in #93 |
| R1-13 | P3 | Forms | A pasted message longer than 1500 characters is cut without a word | fixed in #93 |
| R1-14 | P3 | Bugs | An unknown address with a dot in it (`/kontakti.html`) shows the framework's bare English 404 | fixed in #93 |
| R1-15 | P3 | Bugs | A change of language moves the page by 40 to 100 px in some places (services on a desktop, to Russian) | fixed in #93 |
| R1-16 | P3 | Texts | "Brasika" is not declined in Latvian ("Brasika darbos", "ar Brasika ainavu komandu"). The client's words in Contentful ("Brasika komanda") are placeholder text and go before launch. | fixed in #93 |
| R1-17 | P3 | Texts | A project's date reads "2026. g. jūnijs"; and it is formatted in the server's time zone | fixed in #93 |
| R1-18 | P3 | Feel | The phone menu labels the phone number and the e-mail and colours "Kontakti" like the current page | fixed in #93 |
| R1-19 | P3 | Code | Two paddings and their comments still make room for the branch that was hidden | fixed in #93 |
| R1-20 | P3 | Search | The business's structured data has the whole address in one field and no opening hours or picture | fixed in #93 |
| R1-21 | P3 | Contentful | The site settings entry is tagged `placeholder` though it holds the real phone, address and hours. The owner said yes (25 December 2026); taking a tag off can only be done in Contentful itself, the connector only adds them | open |
| R1-22 | P3 | Security | The revalidation secret may travel in the address, where logs keep it | fixed in #93 |
| R1-23 | P3 | Security | Held back: details are in the review thread | fixed in #93 |
| R1-24 | P3 | Docs | README behind: page weights, "all dependencies current", `/design-system` as dev only | fixed in #93 |
| R1-25 | P3 | Forms | To check: the spam trap is a field named "website", which some form fillers fill in | fixed in #93 |
| R1-26 | P3 | Feel | When a page breaks while drawing, the header and footer go with it | fixed in #93 |
| R1-27 | P3 | Texts | A few words: trade words in Latvian and Russian, the Russian site description, "a slip" in English errors | fixed in #93 |
| R1-28 | Q | Privacy | reCAPTCHA: keep it, or use a check without cookies and without Google | declined |
| R1-29 | Q | Languages | Should a language be remembered when somebody only followed a link, without choosing it? Only a pressed language is, now. | fixed in #93 |
| R1-30 | Q | Clarity | Say where Brasika works near the top, and whether a first visit is free. The place is told since #93. The first visit is free (the owner, 25 December 2026), and the ends of the home and About pages and the contact page say so | fixed in #95 |
| R1-31 | Q | How the work is done | Should staging previews ask for a login? Answered while the review ran: they do now | closed (R1) |
| R1-32 | Q | Feel | The mist over pale, overcast photos: one look on the phone | declined |
| R1-33 | Q | Contentful | 27 unused photos wait for the owner's yes to be deleted. Deleted on 25 December 2026; the 83 that are left are all in use | fixed in #95 |

## Declined

What the owner chose to leave as it is, so no review raises it again without something new. Decisions made before the first review are in `docs/feel.md` ("Tried and rejected") and in the README.

| Finding | Date | Why |
|---|---|---|
| R1-28 | 25 December 2026 | reCAPTCHA stays: the owner doesn't want the site live without protection from spam robots. What was wrong with it (R1-02, R1-03) is fixed instead. |
| R1-32 | 25 December 2026 | The owner looked at the pale photos on the site and likes the mist as it is. |
| R2-18 | 25 December 2026 | styled-components stays: it works, and a move would touch every component for nothing a visitor feels. |
| R2-20 | 25 December 2026 | The photo viewer and the menu stay our own: how they move is part of the feel, and each has its reasons written beside it. |
