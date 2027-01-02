# Keyboard shortcuts

Every key in Scribecue. Press `?` in the app to see them at any time. The layout follows the
[Frazier cheat sheet](https://www.videotovoice.com/docs/en/cheatsheet/mac.html).

`Ctrl/Cmd` means `Ctrl` on Windows and Linux, and `Cmd` (⌘) on a Mac. `Alt` is `Option`
(⌥) on a Mac. [Keys on Mac, Windows and Linux](#keys-on-mac-windows-and-linux) has the
few differences.

![The keyboard shortcuts overlay](../docs/screenshots/shortcuts.png)

## Contents

- [Playing](#playing)
- [Finding blocks](#finding-blocks)
- [Making blocks](#making-blocks)
- [Timing blocks](#timing-blocks)
- [While editing a block](#while-editing-a-block)
- [Changing several blocks](#changing-several-blocks)
- [The dialogue lane](#the-dialogue-lane)
- [AI help](#ai-help)
- [Opening, saving and exporting](#opening-saving-and-exporting)
- [Panels, settings and the view](#panels-settings-and-the-view)
- [Recording](#recording)
- [Changing shortcuts](#changing-shortcuts)
- [Keys on Mac, Windows and Linux](#keys-on-mac-windows-and-linux)

## Playing

| Key | Action |
| --- | --- |
| `Space` | Play / pause |
| `←` `→` | One frame back / forward |
| `Shift+←` `Shift+→` | Three seconds back / forward |
| `Home` `End` | Beginning / end of the video (`Fn+←` `Fn+→` on Mac laptops) |
| `Alt+Shift+J` | Jump to a timecode (`hh:mm:ss:ff`, `hh:mm:ss.mmm`, `mm:ss` or seconds) |
| `Shift+Space` | Play just the selected block |
| `+` `-` | Faster / slower playback |
| `\` | Reset speed to 1× |
| `O` | Loop on / off |
| `T` / `Shift+T` | Next / previous audio track |

## Finding blocks

| Key | Action |
| --- | --- |
| `↑` `↓` or `K` `J` | Previous / next block |
| `PgUp` `PgDn` | Jump 10 blocks |
| `Alt+Shift+←` `Alt+Shift+→` | Start of the block you're in, then the previous block / the next block, from the playhead. With blocks ticked, moves them one frame back / forward |
| `G` / `Shift+G` | Playhead to the block's start / end |
| `C` | Select the block under the playhead |
| `F` | Follow the playhead on / off |
| `/` | Search the block list |
| `Shift+F` | Quick navigation: find a block by text or number |

## Making blocks

| Key | Action |
| --- | --- |
| `Enter` | Create or edit a block |
| `N` | New block at the playhead |
| `Shift+N` | New block filling the gap at the playhead, with a dialogue lane showing |
| Hold `H` | [Hold-to-mark](TRANSCRIBING.md#marking-lines-with-h) a block while the narrator speaks; in Write mode, time [your own read](GETTING-STARTED.md#the-writing-loop) of the selected block |
| `Shift+H` | Change the hold-to-mark reaction offset |
| `X` / `M` | Split at the playhead / merge with the next block |
| `Del` | Delete the block straight away (undo with `Ctrl/Cmd+Z`). The × at the end of each row in the list does the same for that block. With blocks ticked, deletes them after asking |
| `Alt+Shift+D` | Delete a block (asks first) |

## Timing blocks

| Key | Action |
| --- | --- |
| `A` / `S` | Set start / end to the playhead |
| `Q` `W` | Start −/+ 100 ms (with `Shift`: 10 ms) |
| `E` `R` | End −/+ 100 ms (with `Shift`: 10 ms) |
| `,` `.` | Move the block −/+ 100 ms (with `Shift`: 10 ms) |
| `V` / `Shift+V` | [Read the block aloud](WRITING.md), and end it where the reading finishes / the same, without the lead-in |
| `[` `]` | Make the block's reading slower / faster (with `Shift`: by 1%) |
| `L` | [Loop this block](TRANSCRIBING.md#hearing-a-block-again) until you finish editing it |
| `Alt+Enter` | Start a [no-go zone](GETTING-STARTED.md#no-go-zones) at the playhead, then end it there |
| `Shift+L` | [Replay](TRANSCRIBING.md#marking-lines-with-h): back to a block's start after editing it, on / off |

## While editing a block

| Key | Action |
| --- | --- |
| `Tab` `Shift+Tab` | Next / previous field (text → start → end → notes) |
| `Esc` or `Enter` | Close the block. It stays selected |
| `Shift+Enter` | New line |
| `Ctrl/Cmd+Enter` | [Split the block](TRANSCRIBING.md#splitting-merging-and-deleting) at the text cursor |
| `↑` `↓` | Previous / next block, from the start or end time. In the text, they move the caret |
| `Alt+Shift+←` `Alt+Shift+→` | Move the block one frame back / forward |
| `Alt+Space` | Play / pause while typing |
| `Ctrl/Cmd+B` `Ctrl/Cmd+I` `Ctrl/Cmd+U` | Bold / italic / underline |
| `Ctrl/Cmd+Z` `Ctrl/Cmd+Shift+Z` | Undo / redo |
| `Alt+Shift+P` | [Sounds like](WRITING.md) for the selected block |
| `Alt+Shift+T` | [Transcribe](TRANSCRIBING.md#speech-to-text-with-whisper) the selected block, replacing its text |

## Changing several blocks

| Key | Action |
| --- | --- |
| `Alt+Shift+X` | [Tick blocks](GETTING-STARTED.md#changing-several-blocks-at-once) to change several at once, or stop |
| `Shift+X` | Tick or untick the selected block |
| `Ctrl/Cmd+A` | While ticking, tick every block the list shows |
| `Alt+Shift+F` | [Find and replace](GETTING-STARTED.md#changing-several-blocks-at-once) in every block |
| `Alt+Shift+K` | [Check spelling and grammar](GETTING-STARTED.md#checking-spelling-and-grammar) |

## The dialogue lane

| Key | Action |
| --- | --- |
| `Shift+D` `D` | Previous / next free gap in the dialogue, with a dialogue lane showing |
| `Shift+U` `U` | Previous / next block over dialogue, with a dialogue lane showing |
| Click a dialogue line | Select it, so `A` `S` `Q` `W` `E` `R` `,` `.` `G` and `Del` [work on it](GETTING-STARTED.md#fixing-the-lane) instead of a block, and `Enter` corrects its words. `Esc` lets go |
| `Alt+Shift+L` | [Find the dialogue with speech to text](GETTING-STARTED.md#no-subtitles), for a video with no subtitles |
| `Alt+Shift+O` | [Search OpenSubtitles](GETTING-STARTED.md#no-subtitles) for the video's subtitles |

## AI help

These work once you [connect a provider](AI.md#connecting-a-provider).

| Key | Action |
| --- | --- |
| `Alt+Shift+A` | Open or close [AI help](AI.md) |
| `Alt+Shift+I` | [Draft the script with AI](AI.md#drafting-the-whole-script) |
| `Alt+Shift+Q` | [Review the script with AI](AI.md#reviewing-the-script) |
| `Shift+P` | [Add a character](AI.md#characters): drag a box round them on the video |
| `I` / `Shift+I` | Next / previous AI draft to check |
| `Y` | Accept the AI draft |

## Opening, saving and exporting

| Key | Action |
| --- | --- |
| `Ctrl/Cmd+O` / `Ctrl/Cmd+Shift+O` | Open a project or script / open a video or audio file |
| `Ctrl/Cmd+S` / `Ctrl/Cmd+Shift+S` | Save the project / save it as a new file. Only the owner, in a shared project |
| `Alt+Shift+R` | Recents: files you opened or saved lately |
| `Alt+Shift+G` / `Alt+Shift+U` | Open a project from Google Drive / save the project to Google Drive. Saving is only for the owner, in a shared project |
| `Alt+Shift+Y` | Add the project's video to Google Drive, or delete it there |
| `Alt+Shift+M` | [Add a script](GETTING-STARTED.md#adding-scripts-to-a-project): episodes or other scripts, each where it starts. Not in QC or Record mode |
| `Alt+Shift+Z` | [Fit to a new cut](GETTING-STARTED.md#when-the-video-is-edited-again): move the blocks to match a video that was edited again. Not in QC or Record mode |
| `Alt+Shift+N` | Import [no-go zones](GETTING-STARTED.md#no-go-zones) from a segment list |
| `Alt+Shift+E` | Export: every file you can make. Not with a QC package open in QC |
| `Ctrl/Cmd+E` / `Ctrl/Cmd+Shift+E` | Export SRT / WebVTT. Not with a QC package open in QC. Only the owner, in a shared project |
| `Alt+Shift+W` | Close the project and the video, for different work |

## Panels, settings and the view

| Key | Action |
| --- | --- |
| `B` | [Bookmark](GETTING-STARTED.md#bookmarks) at the playhead, ready to name (Write and Transcribe) |
| `Alt+Shift+B` | Open or close Bookmarks (Write and Transcribe) |
| `Alt+Shift+C` | Open or close Comments (Write and QC) |
| `Alt+Shift+S` | Settings |
| `Alt+Shift+V` | Text to speech settings |
| `Alt+Shift+H` | Speech to text settings |
| `Alt+=` `Alt+-` `Alt+0` | Zoom the timeline in / out / to fit |
| `Shift+C` | Text over the video on / off |
| `Shift+O` or `?` | Show all shortcuts |
| `Esc` | Back to the timeline. Closes what's open, or leaves a field or slider |

## Recording

Record mode has its own keys. See [Recording a block](RECORDING.md#recording-a-block).

## Changing shortcuts

Press `?` and click **Change shortcuts**, or open **Settings → Keyboard shortcuts**.

- **Add** a key: click **Add** next to an action, then press the keys. If they're already
  used, Scribecue asks before moving them.
- **Remove** a key: click it.
- **Reset** puts an action back to its usual keys, and **Reset all** does every action.
- **Export** and **Import** share a layout with your team.
- **Record mode** keys only work in Record mode. They can share a key with an action that
  doesn't work there, so `S` still sets a block's end outside Record mode.

**Some can't be changed:** keys with `Ctrl/Cmd`, keys used while typing, and `?` `/` `[` `]` `+`
`−` `Esc`. In Record mode, `Esc` always discards a take, but you can add a key of your own for
it too.

**Your shortcuts are kept in this browser.** To take them to another, with your other
settings, use **Export settings…** under **Storage**.

## Keys on Mac, Windows and Linux

- **Play / pause while typing** is `Alt+Space` on a Mac, and `Ctrl+Space` on Windows and
  Linux, where `Alt+Space` opens the window menu.
- **If `Alt+Shift` switches your keyboard layout** on Windows, use `↑` `↓` or `K` `J` for
  the previous or next block, and `Del` to delete.

Frazier features that Scribecue doesn't have, such as glossaries, snippets and markers, show a short notice when you press their keys.
