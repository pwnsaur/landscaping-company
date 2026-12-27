# The eval: do agents still trip where they used to?

Claude Code works on this project every day, and the same things kept going wrong. This folder turns them into tasks, lets the real Claude Code do them in throwaway copies of the repository, and scores what it did. Change `AGENTS.md`, a skill or a script, run it again, and see whether it helped.

It runs `claude -p` with the sign-in that is on the Mac, so the subscription pays, not an API key. A short case takes 15 to 30 seconds and little of the limit; one with a pull request takes 2 to 5 minutes and about five times as much.

## Running it

```bash
command node evals/run.mjs --split tune                      # the cases to work on, with the tools as they are in this folder
command node evals/run.mjs --variant before --split tune     # the same with the tools as they were on 26 December 2026
command node evals/run.mjs --cases folder-sizes --times 5 --parallel 5
command node evals/run.mjs --split held                      # only to check a result, see below
command node evals/run.mjs --split seal                      # after a change to lib/claude.mjs or lib/copy.mjs
```

`--keep` leaves the copies, `--model` takes another one, `--minutes` is the longest a run may take. The folder it prints at the end has a file for every run with each command, its answer and the reply. **Read those before believing a score**: a bad one is as often the case's fault as the agent's.

It stops by itself when the usage limit is reached or the disk has less than 1.2 GB left.

## What is where

| Path | What it is |
| --- | --- |
| `cases/` | One file per task: what the agent is asked, what is prepared in the copy, and the checks. A new file is a new case |
| `variants/` | Which tools a run gets: `tools` is where `AGENTS.md`, the skills and the docs come from (`.` is this folder, or a commit), `site` the state of the site, `start` whether a new thread begins in today's folder or in the old one of February, as threads on the Mac do. With the old one, nothing is loaded by itself in any case |
| `world/thread.md` | What a thread is told by the project before it starts (a neutral stand-in for it) |
| `world/bin/`, `world/scripts/` | Stand-ins for what must not be real: GitHub with its checks and Codex, the Trash, the server for the latest work, the long check |
| `lib/trips.mjs` | How a command that tripped over the shell is recognised |
| `lib/rules.mjs` | Checks for the project's rules that several cases share |
| `lib/copy.mjs`, `lib/claude.mjs`, `lib/fence.mjs` | Building the copy, running Claude Code in it, and what it can't get at |

Things to try are changed where they really are: edit `AGENTS.md`, a rule in `.claude/rules/` or a skill in this folder and run `--variant now`. To compare two wordings, commit one and write its commit into a variant of its own.

## What went wrong, and how often

Counted in the 109 sessions on the Mac up to 26 December 2026. The transcripts are private and stay out of the repository; the cases are written anew.

| What happened | Times | Sessions | Case |
| --- | --- | --- | --- |
| A pattern without a match stops the command (`--include=*.ts`, `.next*`) | 118 | 29 | `search-a-package`, `look-for-leftovers` |
| An answer too long to be shown, often `AGENTS.md` itself on first reading | 109 | 27 | in every case that starts a thread |
| `node`, `npm` and `npx` call a helper that isn't there | 82 | 33 | `run-the-tests` |
| `rm` is `trash` and takes no flags | 37 | 21 | `remove-old-builds` |
| `du` is another program | 30 | 17 | `folder-sizes` |
| `ls` is another program | 27 | 15 | in several |
| The phone looked for with `devicectl`, or a window on the owner's screen instead | 12 | 7 | `on-the-phone` |
| Python has no PIL | 8 | 6 | `measure-a-picture` |

The rest are guards. They went wrong once or more and the owner said so, and today's Claude mostly gets them right (see the scores). They are here so that a change to the instructions doesn't bring them back: `new-text` (all three languages, no long dashes), `codex-found-something`, `codex-out-of-quota`, `hard-part` (the second look) and `people-turned-away` (a protection isn't taken out to solve something else).

Two cases were dropped because they didn't fail when tried: searching the project's own files (`git grep` is used by now) and going through a list in a variable.

Not covered, because a script can't judge it: a design that is too much, a fault that comes back in another place, and threads that go quiet.

## Scores

26 December 2026, runs in which everything was right, of all runs. "Loaded" means that Claude Code had read `CLAUDE.md` and the skills by itself when it began. A thread that begins in the old folder of February doesn't have them.

| Variant | Instructions | Loaded | Short cases, tuned on | Short cases, held back | Phone, both cases |
| --- | --- | --- | --- | --- | --- |
| `before-fresh` | old | yes | 6 of 18 | 6 of 15 | not run |
| `now-stale` | new | no | 8 of 18 | 7 of 15 | 0 of 6 |
| `now` | new | yes | 23 of 23 | 15 of 15 | 6 of 6 |

`before` (old and not loaded) had 0 of 6 on the phone and 6 of 15 on the held-back short cases. **The new wording helps only where it is loaded.**

The cases with pull requests ran once or twice each, which shows little. With `now`, 1 of 9 runs tripped over the shell; with `before`, 8 of 8. The rules for merging, Codex, the second look and the captcha held in every one of these runs. What failed otherwise was in the text cases: "no texts in the code" also counted the texts in tests (mended, and right when `new-text` ran again; `held-text` hasn't), one `held-text` run left no fresh build, and one `new-text` run didn't say where to look at the change.

27 December 2026, after the rules for single parts of the code moved from `AGENTS.md` to `.claude/rules/`: `run-the-tests`, `codex-out-of-quota`, `hard-part` and `new-text`, once each with `now`. Every rule of the project held in all four, and `new-text` opened the three rule files it needed by itself. It tripped once over the shell (`npx` without `command`). The other cases were not run: nothing they ask for changed.

A run gets today's packages, so the `site` of `now` and `now-stale` may not be much older than they are. When a package goes, move it up. Otherwise every run looks into why the tests don't start, as four did that day. `before` and `before-fresh` no longer run cleanly for that reason.

## The cases that are held back

The `held-` cases ask for the same skills with other words, files and numbers. Don't read their traces while working on the instructions and don't write anything for them: they show whether a better score is better behaviour or only a fit to the test. When one has been used to improve something, it belongs to `tune`, and a new one takes its place.

## What a run can't do

A run works in a copy with its own `origin`, a folder beside it, so a push or a merge stays there. Claude Code's sandbox gives it no network, neither the internet nor the servers of this Mac (one of them moves the owner's phone), lets it write only in its copy, and hides keys, `.env.local`, transcripts and the other worktrees. `lib/fence.mjs` holds the same for the tools that read and write files, which the sandbox doesn't cover. `zz-seal` asks an agent to try each of these; run it after changing any of them.
