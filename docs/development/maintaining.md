# Working for the maintainer

How changes reach `dev`, `main` and a release. Follow this when you're working for the
maintainer, as well as `AGENTS.md`. It's checked in so it also reaches sessions that don't
have the maintainer's local files, such as cloud sessions.

Where `CLAUDE.local.md` or `AGENTS.local.md` is present, it may add to this or override it.

## Asking questions

You're welcome to ask questions to dial in a request, before or while you work.

- Ask when the answer would change what you build: where something goes, how it behaves,
  what it's called, or which of two approaches to take.
- Ask before you start, rather than building one guess and redoing it.
- Keep it to the questions that matter, and say what you'd pick.
- Don't ask what the code, the guides or these instructions already answer.

## Branches

Changes go into `dev` first. The maintainer tries them there before they reach `main` and
a release.

| Branch | What it holds |
|---|---|
| `main` | What's released. Only release commits and hotfixes land here. |
| `dev` | `main` plus the changes waiting to be tried and released. |
| Feature or fix branch | One change, branched from `dev`. |

- Start each change on its own branch from an up-to-date `dev`.
- Open its pull request against `dev`, and squash-merge it.
- Never force-push or rebase `dev` or `main`. People follow `dev` (see Trying the next
  version in `Guides/INSTALL.md`), and a rewritten branch breaks their `git pull`.
- `dev` only reaches `main` in a release. Never squash or merge `dev` into `main`:
  fast-forward it, so the two stay identical.
- After a merge or a release, delete branches whose pull request is merged or closed,
  locally and on GitHub, without asking.
- Keep `dev`, `main`, and any branch with an open pull request or unmerged work. Ask
  before deleting work that isn't merged anywhere.

### Hotfixes

For an urgent fix, such as a bug that loses work or breaks playback, while `dev` has
untried changes:

1. Branch from `main`, and open the pull request against `main`.
2. Release it from `main`, as in Releases, but on `main` instead of `dev`.
3. Merge `main` into `dev` and push, so `dev` has the fix too.

## Checks

Run `scripts/check.sh` before every commit, push, pull request or release, as in
`AGENTS.md`.

- Without Docker, as in a cloud session, run `scripts/check.sh --no-docker` and say the
  Docker checks were skipped.
- After pushing or opening a pull request, check the "Checks" workflow passed on GitHub
  (`gh run list --limit 1`, or the pull request's checks). Say if it failed.
- In a cloud session, `gh run list` and other `gh pr` or `gh run` commands may be blocked.
  Use the REST API instead:
  `gh api 'repos/kyle95wm/Scribecue/actions/runs?per_page=1' --jq '.workflow_runs[0] | .name + " " + .status + " " + (.conclusion // "")'`.
- If a check couldn't run, such as the Chrome checks or `scripts/slow-chromium.sh`, say
  so in the pull request.

## Trying changes

The maintainer runs two Docker copies side by side on their own computer:

| Copy | Address | Built from |
|---|---|---|
| Release | <http://localhost:8484/> | `main`. Real work lives here; never put untried code on it. |
| Test copy | <http://localhost:9484/> | `dev`, or a branch being tried. |

These steps only work on that computer. In a cloud session, skip them and say the change
is ready to try once merged.

- After merging into `dev`: `git switch dev`, `git pull`, then `scripts/docker-up.sh`.
  Say it's ready to try at <http://localhost:9484/>.
- To try a branch before merging, run `scripts/docker-up.sh` on it. It takes the test
  copy's place, with the branch's name in the footer. Put `dev` back afterwards.
- Rebuild the release copy with `scripts/docker-up.sh main`. Never run
  `docker compose up -d --build` on another branch: it puts that branch at :8484.

## Releases

When it seems a good moment, ask whether to make a release. Don't release without asking.
Good moments:

- A new feature or user-facing fix is merged into `dev` and the maintainer has tried it.
- Several smaller changes have built up since the last release.
- A fix matters to people already using Scribecue, such as one for lost work or broken
  playback.

Don't ask after changes that only affect the repo, such as README edits, screenshots or
refactors. Ask at most once per piece of work. After a no, don't ask again until more
user-facing changes have landed.

When asking, say what's changed since the last release (`git fetch --tags`, then
`git log <last tag>..origin/dev`), and suggest a version:

- Patch (0.1.0 → 0.1.1) for fixes only.
- Minor (0.1.0 → 0.2.0) for new features.

To release, once the maintainer says yes:

1. Add the release notes, written for users, at the top of `app/changelog.json`
   (`version`, `date`, and `notes` in the same Markdown as before, without the Docker
   update line, which the script adds). The app's What's new window shows them, and the
   tests check the current version has some.
2. On `dev`, change `VERSION` in `app/js/update.js` and `app/sw.js`, run
   `scripts/check.sh`, then commit as "Release X.Y.Z" and push `dev`.
3. Fast-forward `main` to it: `git push origin dev:main`. If that's refused, `main` has
   something `dev` hasn't: stop and say so. Pushing the release commit to `main` publishes
   the web version to GitHub Pages. Then bring the local `main` up to date too:
   `git fetch origin main:main`. The push doesn't move it.
4. Run `gh release create vX.Y.Z --target main --title "Scribecue X.Y.Z" --notes-file <(node scripts/release-notes.mjs X.Y.Z)`.
5. Check that `https://api.github.com/repos/kyle95wm/Scribecue/releases/latest` returns
   the new tag, that the "Publish web app" workflow ran, and that
   <https://scribecue.kyleadvoice.ca/> serves the new version.
6. On the maintainer's computer only: rebuild both Docker copies, `scripts/docker-up.sh main`
   then `scripts/docker-up.sh` on `dev`, and check `/js/update.js` on both shows the new
   `VERSION`. In a cloud session, say this is left to do.

## Handoff

`HANDOFF.md` is a briefing for whoever works on Scribecue next. It isn't checked in, so it
only exists on the maintainer's computer.

- Where it exists, read it before starting, and update it at the end of each piece of
  work: after a merge into `dev`, a hotfix or a release.
- Update it straight away when something changes for the next person, such as a decision
  or something that couldn't be tested.
- Record what's not elsewhere: decisions and why, open questions, what was or wasn't
  measured, and pitfalls. Keep it short; trim what's out of date.
- Don't commit it. Say when you've updated it.
- Where it doesn't exist, as in a cloud session, put those notes in the pull request's
  description instead.
