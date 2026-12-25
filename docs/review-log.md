# Review log

What each review covered and what became of its findings. The rules are in [`review.md`](review.md).

The full reports, with the evidence and the suggested fixes, are private documents in the review thread. Here every finding has one line, in plain words, and its state. Findings that could be used against the site before they are fixed are listed by number only.

## Reviews

| Review | Date | Kind | Commit on `dev` | P0 | P1 | P2 | P3 | Q |
|---|---|---|---|---|---|---|---|---|
| R1 | 2026-12-25 | Full | `ac45745`; findings checked again on `fe2dc2b` | 0 | 1 | 7 | 19 | 6 |

Of R1's findings, two P2 and one question were already settled by another thread before the report went out (R1-05, R1-06, R1-31). They stay in the list as closed, so nobody raises them again.

The next follow-up starts from the commit of the last row: for R1 that is `ac45745`, so pull requests 82 to 84 are still to be looked at.

## Findings

Newest review first. States: `open`, `fixed in #n`, `closed (R<n>)`, `disputed`, `declined`, `held back`.

A thread that fixes a finding changes its state here in the same pull request.

| Finding | Rank | Side | What | State |
|---|---|---|---|---|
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
