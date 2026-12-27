# The standing review

A second pair of eyes on the whole site. One Claude thread stays open as the project's reviewer and is run from time to time. It runs on a different model from the development threads on purpose: whoever built a thing reads it the way they meant it, and a reviewer should read it the way it is.

The reviewer looks, measures and reports. The development threads fix. The owner decides what is left as it is.

This file says when a review runs, what it covers, how each thing is checked, how findings are ranked and how they are reported. What each review found, and what became of it, is in [`review-log.md`](review-log.md).

## What the reviewer does and doesn't do

- **Reads everything, changes nothing on the site.** No edits to pages, components, texts, styles, Contentful or settings. The only files a review changes are this one, the log, and its own tools in `scripts/review/`.
- **Read-only everywhere else too.** Nothing is published in Contentful, no form is sent that ends in real mail, nothing is posted or changed on the live site, Vercel or GitHub beyond the review's own pull request and the answer to a second look.
- **Leaves other work alone.** Its own worktree from `origin/dev`, its own port (not 4000, 4001 or 4040), and no hands on the phone or on servers other threads started unless the owner gives them.
- **Is independent.** A sentence in the README ("axe reports no violations") is a claim to test, not a result. A claim that is no longer true is a finding.
- **Knows what was decided.** A decision of the owner's is never reported as a defect. See "Decisions" below.

## When a review runs

On the owner's word, in the review thread; a second look when a development thread asks for one. There are four kinds:

| Kind | Covers | When |
|---|---|---|
| **Full** | Everything in "What to check", on the current `dev` | The first review; before `dev` goes into `master`; after a large redesign; when the last full one is more than a month or about 50 merged pull requests old; when asked |
| **Follow-up** | What changed since the commit of the last review, every finding marked fixed, and the basics (below) | The default when the owner says only "review" |
| **Focused** | One page, one area or one pull request, as deep as it goes | When asked |
| **Second look** | One pull request that changes the drawings, the gestures or Back | Before it is merged, every time (`AGENTS.md`, "Pull requests") |

**The basics** run in every kind but the second look, because they are cheap and tell at once when something broke: `npm run check`, a production build, `npm run weigh`, `npm audit --omit=dev`, `npm run translations`, and a walk through every kind of page on a phone width with the console open.

**A second look** is short, because a finished change is waiting for it. Read the pull request's text and its difference, name the few ways it could go wrong that its own checks don't cover, and try those on one build, the way a visitor meets them. Build the `dev` it starts from only when a number needs something to compare with. Pull requests that wait at the same time are joined on `dev` and tried in one build; say how a conflict was joined. What to try:

- drawings: `drawings.mjs` between the two builds. A change that should not show differs in 0 pixels; one that should is looked at from its first moment to its last, on a phone width too
- gestures and Back: `flows.mjs`, then by hand what a script doesn't do: slowly, fast, turned round halfway, let go in the middle, twice in a row. On the owner's iPhone when it is there, because Safari is where these went wrong
- what stands on the changed code elsewhere, and `work.mjs` for what it costs

Answer with one comment on the pull request: the commit that was looked at, what was tried, and either that it can be merged or what has to change first. No number, no line in the log, no report. After a fix, look only at the fix. Something wrong that was there before is a finding for the next review and holds nothing up.

A follow-up finds its range in the log: `git log <commit of the last review>..origin/dev`. Read what changed, then check each changed thing from every side in "What to check" that it touches, and the pages around it. A change to something shared (design system, layout, `Photo`, texts) counts as a change to every page that uses it.

## Before it starts

1. Fetch `origin/dev`, branch from it in a worktree of its own, and write down the commit. That commit is what the review covers, whatever is merged while it runs.
2. Read, in this order: `AGENTS.md`, `docs/feel.md`, `src/design-system/README.md`, the README, this file, the log (open findings, what was declined), and the project's memory (the owner's decisions and tastes are there).
3. Find out what other threads are working on right now. What they are already fixing is not a new finding.
4. Run the basics. If one fails on a clean `dev`, that is the first finding.
5. Build and serve the pinned commit on the review's own port. Everything that is looked at or measured is that build, not a dev server and not another thread's.

## Ground rules

1. **Evidence, or it isn't a finding.** What was seen, where (file and line, or address, width and language), and how to see it again. Numbers come with how they were measured.
2. **Check before reporting.** See it twice. Read the code behind it. Rule out the tool: a headless browser, a snapshot or a stubbed request can lie. A thing that could not be confirmed is reported as "to check", with what would confirm it.
3. **The whole page, on a phone, first.** Then the part, then the desktop.
4. **Rank by who meets it and what it costs them**, not by how interesting it was to find.
5. **Suggest the smallest fix that works**, and say how to tell that it worked. Name a larger alternative only when the small one has a real cost.
6. **Say what is good.** What works well is listed too, so nobody "fixes" it away.
7. **Say what was not covered.** An area that was not checked is listed as not checked, never as fine.
8. **Placeholder content is intended.** Review how the site carries it (length, structure, missing fields), not that it is invented. Do list what has to be replaced before launch.
9. **The repo is public.** A security finding that could be used before it is fixed goes to the review thread only; the log holds its number and "held back" until the fix is live. Private facts (addresses, keys, account names, what the owner said in confidence) never go in the repo.
10. **Twice is a pattern.** When the same kind of finding turns up in two reviews, propose a guard (a test, a lint rule, a line in `AGENTS.md`) instead of a third finding.
11. **Report what is true today.** Other threads merge while a review runs. Before reporting, fetch `dev` again; if it moved, build the newest commit and check every finding on it. What was fixed meanwhile is left out. The log names both commits: the one reviewed and the one the findings were checked on.

## Who to be, and in what conditions

A review walks the site as each of these people. A page that is fine for one can fail another.

- somebody on a phone, in a hurry, who has never heard of Brasika
- somebody careful on a laptop, comparing three companies
- somebody who comes back a week later to find the phone number
- an English or a Russian speaker
- somebody on an old phone or a slow connection
- somebody who uses only the keyboard; somebody who uses a screen reader; somebody who zooms to 200 %; somebody who has turned motion off
- the owner, editing content in Contentful
- a search engine, and somebody pasting a link into a chat
- a spammer, and somebody looking for a way in
- the next thread that has to change this code

And in these conditions, alone and combined where it matters:

- **Width and height:** 320 to 2560 px, a phone on its side, a low window, browser zoom. `npm run layout` covers the range; the pictures still need eyes.
- **Language:** Latvian, English, Russian. Russian runs longest.
- **Visit:** first visit and cold cache; a return; Back and Forward; a reload in the middle; a deep link straight to an inner page; a language change in the middle of a page.
- **Input:** touch, mouse, trackpad, keyboard.
- **Browser:** Chrome, Safari's engine (WebKit), Firefox when it is at hand. Without view transitions, scroll-driven animations or anchor positioning the finished state must simply be there.
- **Things going wrong:** scripts off or failed, a slow or dropped connection, Contentful not answering, a photo that doesn't load, the mail service down, a request that times out.
- **Content at its edges:** no projects, one project, many; a title of 70 letters; an entry without its optional fields; a category with one project.
- **Time:** each season and month (drawings and texts follow the calendar), around midnight and at a month's end.
- **Settings:** reduced motion, more contrast, forced colours, a dark system theme, large text.

## What to check

Fourteen sides. A full review goes through all of them; a follow-up through the ones a change touches. Under each: what to look for, then how.

### 1. Health of the code

- `npm run check` passes with no warnings worth hiding; the build prints nothing unexpected.
- Structure: the layers in `AGENTS.md` hold, files sit where the map says (`docs/map.md`), nothing does two jobs. Large files and long functions: is the size earned?
- Dead weight: unused files, exports, tokens, messages, dependencies, flags and leftovers of removed features.
- Shortcuts: `any`, `as` casts, `@ts-ignore`, `eslint-disable`, `TODO`. Each one: still needed, and does it say why?
- Tests: do they test behaviour or only that something renders? What risky code has none? Snapshots that nobody could review?
- Comments and docs say what the code does today. `README.md`, `AGENTS.md`, `.claude/rules/`, the design-system README and `docs/how-it-works.svg` against reality: drift is a finding.
- Dependencies: current, needed, no known holes.
- The repo itself: nothing large or secret in it or in its history, CI checks what it should.

How: the commands above; `git log --stat` since the last review to see what moves most; `rg` for the shortcuts; read every file that takes input, talks to a network, touches history or scroll, or was changed since the last review; sample the rest by size.

A review of the code alone (R2 was one) reads every file and adds what lint doesn't hold: the length of functions and their branches, promises nobody waits for and stricter TypeScript flags one at a time (ESLint and `tsc` with extra rules as a trial, nothing changed), coverage with every source file counted, the import graph by layer and by feature folder, helpers written more than once, names that script and styles share only by spelling. Then it measures what the reading raised (`work.mjs` below), because half of what looks costly in the code is not.

### 2. Bugs and edge cases

- Logic read line by line where a mistake costs most: the contact form and its route, routing and languages, Back and Forward, gestures, the filter, the photo viewer, fetching and translating content, anything with dates.
- Every "Things going wrong" and "Content at its edges" condition above: what does the visitor see?
- Addresses: unknown paths in each language, a wrong slug, odd parameters (`?kategorija=`, `?par=`), upper case, a trailing slash, a double prefix, a stale language cookie.
- Doing things twice or too fast: double submit, a filter pressed during a transition, the menu opened while a page changes, Back during an animation.
- The console: no errors, no hydration warnings, no failed requests on any page in any language.

How: read the code, then try each case in the review's build with a script or by hand; stub the network for failures.

### 3. Security and privacy

- API routes: who may call them, what they accept, what they do before checking, what an error tells, how often they can be called, how large a body they read.
- What a visitor can inject: form fields into mail, parameters into pages, rich text and links from Contentful into HTML, anything into JSON-LD.
- Headers: content security policy, framing, referrer, permissions, transport security, caching of anything personal.
- Secrets: none in the repo, its history, the browser's bundle, source maps, logs or error pages. Server-only values stay on the server.
- Third parties: what loads from where and when, what it sets or sends, before the visitor did anything.
- Privacy: what personal data is asked for, where it goes, how long it stays, whether the visitor is told (privacy notice, reCAPTCHA notice), cookies and storage.
- The image optimiser, redirects and rewrites: nothing that serves or forwards what it shouldn't.

How: read the routes and `next.config.mjs`; `curl -I` every kind of address; search the built files in `.next/static` for anything that belongs on the server; `npm audit`; call the routes with wrong, missing, oversized and hostile input, but only in ways that end before mail is sent.

### 4. Speed

- `npm run weigh` within its limits, and how close.
- On a phone profile (slow 4G, processor slowed 4×) and on a desktop: first text, largest picture or text, layout shift, time blocked by scripts, what a tap costs.
- What is sent: page, script, styles, fonts, photos (right size and format for the slot), number of requests, anything fetched and never used.
- While it runs: frames while scrolling and during each animation, long tasks, memory after many page changes, work done off screen, and the memory of the canvases (every one a page makes, also those never put on the page) on a phone, a tablet and a large screen.
- Caching: what the server says about pages, photos, fonts and scripts.
- What fetching ahead costs a visitor on mobile data.

How: measure the review's production build in Chrome through `playwright-core` with the same profile every time, three runs, the middle one counts; compare with the numbers of the last review in the log and in the README. Field numbers from Vercel Speed Insights when they can be reached.

### 5. Accessibility

- axe-core (WCAG 2.2 AA and best practices) on every kind of page, also with the menu open, the photo viewer open, the form with errors and the form sent.
- Keyboard: everything reachable, in a sensible order, always visibly focused, nothing traps, Escape closes, focus returns where it came from.
- Screen reader: one `h1`, headings in order, landmarks, names of links and buttons that make sense alone, what is announced when something changes, decoration hidden.
- Sight: contrast of text on every background it can stand on (drawn skies, photos, mist), 200 % and 400 % zoom, more room between letters and lines, forced colours.
- Motion: with reduced motion everything is simply there; nothing that moves for long can't be left behind.
- Touch: targets large enough and far enough apart; no gesture without another way.
- Forms: fields have real names, errors are tied to their fields and announced, the browser can fill them in.
- Language: `lang` on the page and on words in another language.
- Photos: alt text that says what is there, or silence where the link already says it.

How: axe through a script on the review's build; tab through every page; read the accessibility tree; measure contrast from pixels where a background is drawn.

### 6. Search engines and sharing

- Every page in every language: a title and a description of its own, in that language, of a sensible length.
- Canonical address, `hreflang` to all three languages and `x-default`, each pointing back.
- The sitemap lists exactly the pages that exist; `robots.txt` says what is meant; the rule that keeps the site out of search engines before launch does that, and will stop when it should.
- Status codes: 404 for what doesn't exist, in every language; redirects in one step.
- Structured data that is valid and true.
- Link previews: picture (size, weight, it exists), title and text for each kind of page and language.
- Icons and the name shown when the site is saved to a phone.

How: a script that opens every address of the sitemap and collects these into one table; look at the table for doubles and holes; fetch `robots.txt`, `sitemap.xml` and a missing page with `curl`; check the live site's answers too, reading only.

### 7. Pages and flows at every width

- Every page, three languages, the widths above: nothing cut, overlapping, alone on a line, scrolling sideways or soft.
- The flows, start to end: arriving and reaching the contact form; walking the projects, filtering, opening one, the photo viewer, the next project, back; the services and one service; changing the language in the middle; the phone menu; a wrong address and the way home from it.
- States that are seen rarely: loading, empty, error, sent, the 404.
- Back, Forward and reload at each step.

How: `npm run layout -- --url <the review's server>` and look at what it leaves; scripted walks at 390 and 1280 px with pictures at each step; the same walk once in Safari's engine.

### 8. Languages and texts

- All three catalogues read from the first key to the last: spelling, grammar, diacritics, the polite form, one word for one thing everywhere.
- The voice in `docs/feel.md` ("Words"): one line that opens a door per screen at most, the rest plain; buttons, labels and errors plain; nothing urges; no long dashes.
- Each language written, not translated: does the English read as English and the Russian as Russian?
- Stored translations of Contentful texts against their Latvian: complete, true, in the same voice. Nothing Latvian left on an English or Russian page.
- What changes with the language besides words: quotes, dates, numbers, phone numbers, the order of a name and its detail.
- Texts nobody sees at first: metadata, alt texts, labels for screen readers, errors, the mail to the owner.

How: read the files; `npm run translations`; open each page in each language and search the rendered text for Latvian letters where none belong.

### 9. Forms and errors

- The contact form: empty, each field wrong in each way, pasted text, very long text, other alphabets, a number from another country; what is kept when something fails; what happens on a second press.
- Every answer of the server shown as it should be: sent, invalid, security failed, unavailable, too slow, no connection.
- The mail itself, read in the route's code and tests: what it contains, what it can be made to contain.
- Error pages: the 404 in each language, an error while a page renders, a page whose content is gone.

How: drive the form in the review's build with the request to `/api/send-mail` answered by the script, so no mail leaves; read the route and its tests for the rest.

### 10. Contentful content

- The model, `src/types/contentfulTypes.ts` and the README table say the same.
- Every entry: fields filled, links that lead somewhere, slugs, dates and categories that make sense, photos with a description and a sensible size.
- Things lying around: drafts, changed and not published, entries and photos nothing links to.
- The texts: Latvian grammar and voice, no long dashes, facts that agree with each other and with the pages built from them.
- The `placeholder` tag on everything that is a placeholder, and nothing real under it.

How: the Contentful connector, reading only; compare with what the pages show.

### 11. Logic and clarity for somebody new

- Five seconds on each page: who is this, what do they do, where, and how do I reach them?
- The order of a visit follows "The walk" in `docs/feel.md`: the contact comes when the wish is ripe.
- Names in the menu say what is behind them. No dead ends. Nothing important only behind a secret.
- What a careful visitor asks and doesn't find: where they work, what a job costs or how a price is made, how long it takes, who the people are.
- Facts agree across pages: hours, the steps of the work, the number and names of the services, the area.
- A thing shows what it does (R3 was a walk for only this). Everything that can be pressed wears one of the looks in "It shows how it works" (`src/design-system/README.md`) and nothing else does; it answers a finger, a pointer and the keyboard; things of one kind behave alike (a photo that opens beside one that doesn't is a finding); what looks like a list to press can be pressed. `signs.mjs` counts it, a real phone confirms it.

How: walk it cold, on a phone, in each language, writing down every moment of doubt before reading any code.

### 12. The feel

Measured against `docs/feel.md` and `src/design-system/README.md`, never against taste alone.

- The one sentence and the kernel: is it beautiful, the whole page, on a phone?
- The four questions of the vine for everything new: does the vine reach it, does it grow out of the page, is it a true taste, is it still quiet?
- "The walk": which of the five feelings is each part for?
- "Close, but not it": has a good quality gone a step too far?
- What it is made of: light, edges, depth, space, time, touch, letters, words, silence.
- "Before calling something done", all eight questions, for each page.
- "It shows how it works": one look for one job, the same everywhere, one primary thing per view.
- "Alive, not animated": a list of everything that moves, each held to the five questions. One ambient movement on a screen. Plays once, not after Back, not with reduced motion.
- Distances and type: each gap is one of the five and says what two things are to each other; each text is one of the roles.
- Nothing from "Tried and rejected" has crept back.
- "Where the pages stand": the reviewer's own reading of each page beside the one written there.

How: pictures of every page at 390 and 1280 px, top to bottom, looked at with blurred eyes first; then the page in motion, scrolled slowly and fast; then in Safari's engine. What only a hand can judge (a flick, a swipe back, the address bar, how a press gives) is listed for the owner to try on the phone.

### 13. Decisions to look at again

Earlier choices that may no longer serve the site, in code, design, content or process. This is the one place where a decision may be questioned, and only with something new: a measurement, a changed circumstance, a cost that was not visible then. A few per review at most.

### 14. How the work is done

- The branch and deploy rules hold and still make sense. CI catches what it is trusted to catch.
- What is set up outside the repo and what is only assumed: environment variables, the webhook, analytics, the domain.
- The launch list: what stands between `dev` and a real, indexed site.
- Instructions that contradict each other or the repo, in `AGENTS.md`, `.claude/rules/`, the README, the project's settings or memory.
- The Mac: old worktrees, builds and servers left behind, disk space.

## Decisions

What the owner chose on purpose is not a defect, however a reviewer would have chosen. Before reporting, look for the thing in:

- `docs/feel.md`, "Tried and rejected" and "Where the pages stand"
- the README ("left alone", "the owner's decision"), and what its status told until 25 December 2026: `git show 3969ecc:README.md`
- the project's memory
- the log, "Declined"

Found there: leave it, or, with new evidence, put it under "Decisions to look at again". Not found, and it looks deliberate: ask in the report instead of assuming either way. When the owner declines a finding, it goes in the log with the date and the reason in a few words, and is not raised again without new evidence.

## Ranking

| Rank | Means | For example |
|---|---|---|
| **P0** | The site is broken for many, a message can be lost, something leaks, or going live would break a law. Before anything else | The form says "sent" and nothing arrives |
| **P1** | A visitor on a common device meets it, and it costs trust or a contact; a wrong fact; a page hidden from search; an accessibility failure that locks somebody out; the feeling broken where it matters most | A title cut on a 390 px phone; the first screen of the home page feels pushed |
| **P2** | A rarer case, a clear improvement, or debt that will cost soon | A layout that breaks at 820 px in Russian; a risky function without a test |
| **P3** | Polish. When somebody is nearby anyway | A gap that is `next` and should be `close` |
| **Q** | Not a defect: a question or a choice for the owner | "Should a project show its year?" |

Each finding also says how sure it is (**seen**, **likely**, **to check**) and roughly how large the fix is (**S** under an hour, **M** a session, **L** more). Within a rank, findings are ordered by what they cost visitors.

A finding about the feel is ranked like any other, by where it is and who meets it.

## A finding

```
R3-07  P2  Speed  seen  S
The cover of a project is fetched twice on phones
Where: /projects/<slug> at 390 px, all languages; src/components/projects/ProjectCover.tsx:41
Seen: two requests for the same photo, 828 and 1080 wide (network log, three runs)
Costs: about 90 KB and 0.3 s on slow 4G for every visitor who opens a project
Fix: use the `cover` preset in the preload as well
Check: one request for the cover in the network log
```

The number is `R<review>-<finding>` and never changes. Titles are plain words that the owner understands without the code.

## The report

Three places, from short to long:

1. **The thread.** A few lines for the owner: the state of the site in a sentence, the findings that matter most, what is good, and the link to the rest.
2. **The report**, a private document attached in the thread: the summary, a table of numbers (check, build, weights, speed, axe, audit) beside those of the last review, findings in order of rank, what is good and should stay, decisions to look at again, what was not covered and why, things for the owner to try by hand, and a suggestion of how to group the fixes into threads.
3. **The log** in the repo, [`review-log.md`](review-log.md): one row per review with its commit, and one line per finding with its state. It goes in by a pull request into `dev`, with the README's date.

## After a review

- A development thread that fixes a finding changes its line in the log in the same pull request: `fixed in #<number>`. One that finds the finding wrong writes `disputed` and why.
- The next review checks every `fixed` and every `disputed`: `closed` when it holds, `open` again when not.
- The owner's "leave it" makes it `declined`, with the date and the reason.
- When a review missed something that the owner or a visitor found later, the check that would have caught it is added to this file.

| State | Means |
|---|---|
| `open` | Reported, nobody has taken it |
| `fixed in #n` | A pull request says it is fixed; the reviewer has not looked yet |
| `closed (R<n>)` | The reviewer saw the fix hold |
| `disputed` | A development thread thinks the finding is wrong |
| `declined` | The owner chose to leave it |
| `held back` | Details are in the review thread only, until the fix is live |

## What a review may cost

A review that empties the owner's usage limit is a finding against the review. The first three reviews and most of the slop audit cost about 79 million tokens (26 December 2026). Three quarters of the review thread's own share went into reading its grown context again with every step, and each of the audit's readers cost half a million, because every one opened file after file.

1. **The context is the cost.** Every step reads all of it again. A script writes what it found to a file and prints one line per thing, about thirty at most. Read a difference, not the files. A picture only when the picture is the evidence.
2. **Few, larger steps.** One script that tries everything beats ten looks. Use the repo's scripts before writing a new one.
3. **Try what is new.** What a pull request's text has already measured is not measured again, unless it is the thing in doubt.
4. **A script gathers, an agent judges.** When the owner asks for agents, each gets one file to read that a script has packed: the lines in question, numbered, with every other place that mentions their names. Never the whole tree to wander in. A smaller model may nominate; judging stays with the review's model. One reader per batch, fewer than ten agents at a time, and the report says where a smaller model read.
5. **Measure it.** The session's transcript holds the usage of every step. The reply that ends a review says what it cost.
6. **Often no agent is needed.** The last step of the slop audit (27 December 2026) was done by one fresh session: it read the five packs a script had made, judged all 223 places and the 19 possible bugs itself, and searched the commit only where a pack left a doubt. About 0.8 million tokens, counted the same way as the 79 million above.
7. **Start fresh.** A long session carries its past into every step. Before a full review, ask the owner for a new session; `docs/review-log.md` and the project's memory hold what the last one knew.

## Tools

- The repo's own: `npm run check`, `npx next build`, `npm run weigh`, `npm run layout`, `npm run translations`, `npm audit --omit=dev`, `npm outdated`.
- The review's scripts in `scripts/review/` (below), which drive Chrome through `playwright-core` with the same settings every time, so numbers from two reviews can be compared. What they write (pictures, tables) goes to a scratch folder outside the repo.
- Safari's engine on the Mac through a small Swift window. The iPhone only when the owner hands it over.
- The Contentful connector, reading only. The site's own delivery key reads everything that is published in one request.
- `curl` against the review's own server, and against the live site for headers, `robots.txt` and the sitemap.
- When it is done: stop the review's server and delete its build. The Mac is short on room.

### The review's scripts

They need the review's build running (`npx next build && npx next start -p 4055`) and a scratch folder:

```bash
export REVIEW_URL=http://localhost:4055 REVIEW_OUT=/tmp/brasika-review
node scripts/review/seo.mjs          # every page of the sitemap: titles, descriptions, canonical, hreflang, structured data
node scripts/review/console.mjs      # console errors, failed requests, other sites contacted, what is sent
node scripts/review/vitals.mjs       # first text, largest picture, layout shift, blocked time; slow phone and desktop
node scripts/review/a11y.mjs         # axe-core on every page and state (comes with ESLint's rules; AXE=<path> for another version)
node scripts/review/contrast.mjs     # contrast of every text against the pixels behind it
node scripts/review/flows.mjs        # the walk to a project and back, language, menu, the form in every state
node scripts/review/drawings.mjs     # two builds side by side: every canvas at 156 moments and whole pages, pixel by pixel
node scripts/review/conditions.mjs   # scripts off, no connection, motion off, forced colours, text spacing, keyboard, New Year
node scripts/review/shots.mjs        # every page screen by screen, on sheets to look at (--device, --lang, --kind)
node scripts/review/signs.mjs        # every link, button and field: the sign it carries, how large it is to press,
                                     # whether it answers a finger, a pointer and the keyboard; what wears a sign and can't be pressed
node scripts/review/work.mjs         # what a page does while it is open: frames and layout questions at rest, canvases and their memory,
                                     # the ten seconds after a link press, what stays behind after many page changes, processor profiles
```

`flows.mjs` and `a11y.mjs` never send mail: reCAPTCHA and `/api/send-mail` are stand-ins (`browser.mjs`).

`shots`, `contrast`, `signs` and `a11y` open their pages with a clock that runs ten times faster (`hurry.mjs`) and four at a time; `console` keeps ordinary time, because it counts what comes when, and opens eight. `vitals`, `work`, `flows` and `conditions` measure time or movement themselves and stay as they were. For a picture in between: `npm run look`.

### Ways the tools have lied

Written down so the next review doesn't report them:

- A colour made by `color-mix()` is given as `color(srgb 0.9 0.9 0.8)`, not as `rgb()`: read as 0 to 255 it looks black. `contrast.mjs` resolves colours through a canvas.
- `/_vercel/insights/script.js` and `/_vercel/speed-insights/script.js` only exist on Vercel. On a local server they are 404s that mean nothing.
- The Mac's file system ignores upper and lower case, so `/EN` answers like `/en` on a local server. Vercel does not.
- A full-page screenshot does not scroll, so everything that appears while scrolling is still hidden in it. Photograph screen by screen (`shots.mjs`).
- "First heading below the header" is not the same heading after a change of language. Measure how far each thing that was on screen has moved.
- Text that appears while scrolling is hidden again once the page is back at the top, so it has to be looked for at every step down the page. And text that is see-through on purpose (the counts in the project filter) must not be mistaken for text still on its way in. `contrast.mjs` does both.
- Text measured a quarter of a second after a scroll may still be on its way in: until December 2026 `contrast.mjs` reported the last title at the end of a service page on a phone as 1 : 1 every time. With 0.7 seconds or more, the finding was gone.
- A counter that keeps what it counts keeps it alive. A list of every canvas a page made held on to the pages those canvases stood on, and the site seemed to leak 1,900 elements with every round. `work.mjs` holds them weakly.
- `jest --coverage` counts only the files some test loads: 80% where every file counted gives 46%. Ask with `--collectCoverageFrom='src/**/*.{ts,tsx}'`.
- With the processor slowed down in Chrome, a sampling profile reports less script time, not more. Compare profiles only at the same speed.
- A profile of script shows what the code asks for, not what painting a canvas costs. Half a millisecond of script per frame says nothing about a phone's graphics chip.
- A click made in script on a link that has no page to open (a modified click, an e-mail address) can still load a page and end the measurement. Stop the link's own action first.
- A function's name is gone in a production build. A profile's hot spot is found again by the text around its position in the chunk.
- A line that is drawn while a thing comes up the screen is not there when the page stands at its top. Read how a thing looks while it is in view (`signs.mjs` walks down the page for that). And an underline is drawn in four ways on this site: as a text decoration, a background, a shadow and a border.
- On an iPhone a finger that rests half a second on a link opens Safari's own preview of it, and the page behind stops answering. Hold a quarter of a second at most, and stop the link's own action first.
- `main` can take the focus (`tabindex="-1"`), so "is it inside something with a tabindex" says yes for everything on the page.
