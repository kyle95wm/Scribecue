# Working on Scribecue

Instructions for AI coding agents, such as Codex or Claude Code, working on Scribecue. People
contributing by hand are welcome to follow them too.

## Read local instructions first

Before anything else, look for these files in the repository root and read any that exist:

| File | What it is |
|---|---|
| `AGENTS.local.md` | Your own instructions, not checked in. |
| `CLAUDE.local.md` | The same, for Claude Code. |
| `HANDOFF.md` | Notes on where the work stands, if someone left you one. Not checked in. |

Where a local file disagrees with this one, follow the local file. It knows more about your
setup.

Working for the maintainer, such as in a cloud session? Also follow
[Working for the maintainer](docs/development/maintaining.md): branches, hotfixes and
releases.

## The project

Scribecue is plain HTML, CSS and JavaScript, with no build step. The app is in `app/`,
the user guides in `Guides/`, and design notes in `docs/development/`.
[Development](Guides/INSTALL.md#development) says how to run it.

## Checks before committing

Before every commit, push or pull request, run:

```bash
scripts/check.sh
```

- It must end with "All checks passed". Fix any failure first. Don't commit around it.
- Without Docker, run `scripts/check.sh --no-docker`. It ends with "All checks passed (without
  Docker)". Say the Docker checks were skipped.
- The same checks run on GitHub for every pull request. Check they pass there too.
- When adding a feature or fixing a bug, add or update tests in `tests/`, where the code can
  be tested without a browser.

## Slower computers

Scribecue has to work well on less powerful computers. Test every change for that, as well
as for whether it works:

- Run it in headless Chrome, muted, with the CPU slowed 4–6× (the DevTools Protocol's
  `Emulation.setCPUThrottlingRate`). `scripts/slow-chromium.sh` does this in Docker.
- Check that playback stays smooth and readings start on time.
- Check that typing and the timeline don't freeze.
- Long jobs, such as waveforms and exports, should keep the page responsive and show progress.
- A two-hour film shouldn't need to fit in memory at once.
- Put heavy work in a worker or in small steps, not in one long task on the page.
- In your pull request, say what you measured, such as frame rate or long tasks. If you
  couldn't test on a slower setup, say so.

Always start test browsers with `--mute-audio`. Test videos have sound.

## Documentation

Keep the README and guides easy to take in.

- Short sentences and plain words. Say what to do first, then why, only if it helps.
- One idea per bullet or paragraph.
- Put keys and settings in tables where there are several. Name keys as Ctrl/Cmd, Alt and
  Shift, not Mac symbols.
- Leave out how things work inside unless the reader needs it to decide something.
- When adding to a guide, look at the whole section. Replace or trim what's there, rather
  than only appending.
- The README stays short. Details belong in the guides.

## Keeping guides current

A change to what people see or do can leave a guide out of date. Check in the same change:

- Search `Guides/`, `README.md` and `docs/development/` for the feature's names, buttons,
  keys and behaviour.
- Search the app's own text too: the shortcuts overlay in `app/index.html`, tooltips, toasts,
  the tour and the setup.
- Read every step of the tour (`app/js/tour.js`) and its loop cards. If a change adds,
  moves, renames or removes something a step shows or describes, update that step, and
  `tests/tour.test.mjs` to match. A new part of the header or the area under the video may
  need a step of its own.
- Fix what no longer matches, and remove what no longer exists. Small changes count too.
- After changing a guide's headings, run `node scripts/guide-contents.mjs` to update its
  Contents list. Keep the names of existing headings: the app, and older versions of it, link
  to them.
- In your pull request, say which guides you changed, or that none needed it.

## Design language

New features should look and read like the rest of Scribecue. Before writing new UI, find
the nearest existing part and reuse how it does it.

- **Colours:** use the tokens in `:root` in `app/css/style.css`, such as `--accent`, `--ok`,
  `--warn` and `--bad`. Don't add hex colours, in CSS or in canvas code. Read tokens with
  `getComputedStyle`.
- **Controls:** reuse the existing buttons, menus, fields, dialogs (`.updbox`) and the
  indicators under the video (`#ind`). An on/off choice is a button with `aria-pressed`, not
  a bare checkbox.
- **Text:** numbers, times and levels in `--mono`; sentences in `--sans`. Use a real minus
  sign (−) in numbers people read.
- **Words:** use the app's terms, such as "block" (not "line" or "cue"). Phrase new messages
  like the existing toasts and tooltips.
- **Each mode is complete:** hide what doesn't apply in a mode. Update the footer's key hints
  and the shortcuts to match.
- **Check it by eye:** screenshot the new UI next to an existing part of the app, and fix
  anything that looks out of place.
- If something truly needs a new style or token, add it to `style.css` with the others, and
  say so.

### Short windows

People use Scribecue on laptops, with browser tabs and a bookmarks bar taking room. The
Export window (#149) and the File menu (#150) both broke in short windows.

- Anything that opens over the page has to fit a page about 900 × 500 px. That covers
  menus, dialogs, drawers, popovers and tooltips.
- When it's taller than the window, it scrolls inside, downwards. It never runs off the
  window, scrolls sideways or moves the page.
- Menu items are one line: the name and its key. Put any explanation in a tooltip
  (`data-tip`), not under the name.
- When adding an item to a menu or a dialog, check the whole thing still fits.
- Check it by eye at about 900 × 500 as well as full size, with every optional item
  showing, such as the Google Drive items.
- Reach the last item with the arrow keys and with Tab. The page and the header must not
  move.
- `scripts/check.sh` runs `scripts/fit-check.mjs` at 900 × 500. It checks every dialog,
  the File menu, the drawers, each Settings section, the tour's cards, the right-click
  menus and the longest tooltip. At 720 × 600, the narrowest it supports, nothing may be cut
  off. A new kind of menu or popover needs adding to it. It also checks that keys stay in
  every open dialog, away from the script behind.

## Where things go

Every part of the window has a job. Put a new feature in the part whose job it fits. Don't
add a button to the header for it.

| Part | What goes there |
|---|---|
| Header, left | The name, the mode switch, and the project and media names. |
| Header, right | Menus and actions for the whole project: **File**, Share, Settings, and **?** for the shortcuts. Nothing else. |
| **File** menu | Starting, opening, saving and exporting projects. |
| **Export** window (File → Export…) | Anything that makes a file to hand on, in the group for who it's for. |
| Side bar (`#rail`) | One icon for each drawer beside the video: Comments, Bookmarks, AI help. |
| Drawers (`.aidrawer`) | Work that sits beside the video while you write, opened from the side bar. |
| Block editor, in the list | Anything about one block. |
| Under the video (`#ctrls`, `#ind`) | Playback, and settings that are on now. Indicators show only while on. |
| Timeline | Things at a time: blocks, takes, bookmarks, comments. |
| Footer | Key hints for the mode, and the version. |
| Settings | Choices you set once. Add a section with `addSection`, or add to the nearest one. |
| Dialogs (`.updbox`) | One task at a time, such as an export's options. |
| Toasts | Short messages that something happened, or why it didn't. |
| Under the header (`#jobBox`) | Long jobs, with progress and Stop. |

- **Header space is spent.** It must fit a window about 900 px wide. If something seems to
  belong there, ask first, and say what moves to make room.
- **A new drawer** gets an icon in the side bar: our own line drawing, a short name in
  `aria-label` and `data-tip`, with its key. Opening it closes the other drawers, and opening
  them closes it (see `closeOthers` and `closeAi` in `app.js`). Hide its icon in modes it
  doesn't work in.
- **A new menu item** goes in the group it fits, with its key on the right, as in File. A
  new export is a choice in the Export window's group for who it's for.
- **Keys:** every action has one in `keymap.js`, shown in the shortcuts overlay. Add it to
  the footer's hints only if it's used all the time.
- When a part gets crowded, say so, and suggest a home for its contents, rather than
  squeezing more in.

## Screenshots

If a change visibly alters what the README screenshots show, retake them with
`scripts/screenshots.sh`. Look at every image before committing: the change shows, nothing is
cut off, and no dialog is in the way.

## Other audio description tools

Scribecue takes ideas from Frazier and other tools: workflows, keyboard habits and familiar
layouts. It stays its own product.

- Don't copy another product's logo, icons, colours, fonts, screenshots, or the wording of
  its interface or help.
- Draw our own icons and write our own wording.
- Saying "as in Frazier" to explain a behaviour is fine.
- Don't suggest Scribecue is made by, endorsed by, or affiliated with another product.
- Don't reverse-engineer another product's code, private file formats or data. Open formats
  such as SRT, WebVTT and BWF are fine.

## Not planned

Some features won't be added. Don't build or suggest them.

- **A mixing mode.** Mixing belongs in a DAW, which does it better. Audio plugins don't
  work reliably in a browser. Scribecue hands the mixer clean, timestamped files instead.

## Pull requests

- Branch from `dev` and open a pull request against `dev`. Changes are tried there before
  a release.
- Leave `VERSION`, `app/changelog.json` and releases to the maintainer.
- Describe what changed for users, what you tested, and what you couldn't test.
