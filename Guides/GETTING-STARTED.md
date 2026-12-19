# Getting started

How Scribecue is laid out, the loop you work in, and how to save and export.

## Modes

The switch next to Scribecue’s name chooses what you’re doing.

| Mode | Use it for |
| --- | --- |
| **Transcribe** | Time existing narration with H. Whisper can type it for you. |
| **Write** | Write descriptions and hear them with text to speech. |
| **QC** | Review scripts; the package creator decides whether edits are allowed. Listen to original readings or programme sound, and leave comments. |
| **Record** | Narrate your own script against the video. Another narrator gets a [recording file](RECORDING.md#making-the-recording-file) instead. |

Switching keeps your work. QC follows the package’s saved editing permission. Comments work in Write and QC.

The first time you use a mode, a short setup for it opens. That includes opening a file that switches modes, such as a QC package or a recording file. You can skip it.

![Setup asking what you're working on: transcribing, writing or QC review](../docs/screenshots/setup.png)
[The QC guide](QC.md) explains voice checks and portable review packages.

## Settings

**Settings**, at the top (`Alt+Shift+S`), has everything you set up rather than use while
you work. It's in sections down the left:

| Section | What's in it |
|---|---|
| **General** | Your name, setup and the tour, updates |
| **Editing** | Replay, Lead-in, what dragging across the empty timeline does, spelling and grammar, and Return to start in Record mode |
| **Transcribing** | Marking with `H`, speech to text |
| **Appearance** | Highlight colour, text over the video, text size, floating video |
| **Text to speech** | Voices, reading aloud, timings, audio exports |
| **Online voices** | Google Cloud and Amazon Polly keys, and the browser's online voices |
| **AI help** | Your AI provider, a TMDB key for the cast, and an OpenSubtitles key |
| **Keyboard shortcuts** | Changing your keys |
| **Storage** | What's kept in this browser, and backing up your settings |
| **Stats** | Time worked, blocks written and takes recorded |
| **Diagnostics** | Details to send with a problem report |

To find a setting, type in **Search settings** at the top (`Ctrl/Cmd+F`). Press `Enter`
for the first result, or click one to go to it.

![Settings searched for voice, listing the Google, Amazon and browser voice settings first](../docs/screenshots/settings-search.png)

Settings that are on show under the video, such as `REPLAY` or `STT`. Click one to open its
section. `TTS` is different: clicking it turns text to speech off or on for the open project.

**Run setup again**, under **General**, asks the first-time questions again. In Record mode, it sets up recording.
Nothing changes until you press **Finish**.

**Your name**, under **General**, is optional. It goes on your comments and on the blocks you change.
Once someone else has changed blocks too, an open block shows who changed it last.

**Appearance** changes how Scribecue looks in this browser. The first setup asks about it too:

| Setting | What it changes |
|---|---|
| **Highlight colour** | Buttons and switches that are on, the mode switch, and the chosen block |
| **Text over the video** | The style, size, background and position of the block shown over the picture |
| **Text size** | The blocks in the list and the block editor |
| **Floating video** | Whether the video floats in this tab or in its own window |

For the text over the video, **Burnt in** looks as it does in a video with subtitles. Its size,
background and position are set, so those rows are greyed out. Pick **Classic** for the look
from before 0.114.0, with the ones you choose. For its dark box too, pick a **Dark** background.
To keep clear of captions already in the video, pick Classic and put the text at the **Top**.

**Reset to defaults** undoes them all.

**Back up settings**, under **Storage**, saves your settings to a file. Import it in another
browser to set it up the same way. Projects aren't in the file. API keys are only in it if
you turn on **Include API keys** when exporting. To take everything, see
[Moving your work](INSTALL.md#moving-your-work).

**Stats** shows how much you've done: time in each mode, projects worked on, blocks and
words written, and recording time and takes. Pick **Last 7 days**, **Last 30 days** or
**All time**.

- Time counts while you type, click, play or record. It stops after 5 minutes without any.
- Blocks and words count what you write. Scripts you open or add don't count, and neither
  do others' changes or suggestions you accept.
- Stats stay in this browser. They aren't in projects or settings backups.
- **Reset stats…** starts counting again from now.

![Settings, with its sections down the left and General showing](../docs/screenshots/settings.png)

## The loop

Most of the work is one short loop, repeated for every line. Press `?` at any time to see
every shortcut.

### The writing loop

In **Write** mode, with text to speech on (`Alt+Shift+V`). Open the video with
`Ctrl/Cmd+Shift+O`, then repeat:

1. **Find a gap.** Press `Space` to play, and again to stop where there's room. `←` `→`
   move one frame.
2. **Write.** Press `Enter` to make a block at the playhead, and type the line. Its end
   follows how long the reading takes. The reading time turns red if it doesn't fit before
   the next block.
3. **Close it.** Press `Esc` or `Enter`.
4. **Listen.** Press `V` to hear it with the video. `[` `]` make this block's reading
   slower or faster. To hear the moments before it too, set a **Lead-in** in Settings,
   under Editing.

**To read it yourself instead,** turn text to speech off for the project (click `TTS`
under the video). Then select the block and hold `H` while you say the line. When you let
go, the block ends there.

- **Need a breath?** Let go, then hold `H` again to carry on.
- **Fluffed a word?** Step back with `←` to just before it, and hold `H` to redo the rest.
- **Start over:** press `G` to go to the block's start, then hold `H`.

### The transcribing loop

In **Transcribe** mode. Open the video with `Ctrl/Cmd+Shift+O`. Press `T` to switch to
the description track. Then repeat:

1. **Play** to the next line with `Space`.
2. **Mark it.** Hold `H` while the narrator speaks, and let go when they stop. A block
   opens for typing.
3. **Type it,** then press `Enter` or `Esc`. Playback carries on.

Press `L` to hear the block again while you type.

With [speech to text](TRANSCRIBING.md#speech-to-text-with-whisper) on, the line is typed
for you, so step 3 is just checking it. [Transcribing](TRANSCRIBING.md) has the details.

### The recording loop

In **Record** mode. A narrator opens the recording file and the video together. Narrating
your own script, pick **Record** on the mode switch. Then select the first block and repeat.

1. **Record it.** Press `Enter` or `R`. The video plays from a few seconds before the
   block. Read when the picture reaches the line, then press `Enter` or `Space` to stop.
2. **Tidy it.** Press `S` to trim the silence off both ends of the take and start it at
   the block. Not happy? Press `Enter` again for a new take.
3. **Go on** to the next block with `Alt+Shift+→`.

**Only the end went wrong?** [Punch in](RECORDING.md#punching-in): press `E` to put the
playhead at the end of the take, step back with `←` to where to pick up, then press
`Shift+Enter`.

[Recording narration](RECORDING.md) has the details.

## Editing a block

Click a block in the list to open it. The playhead stays where it is while you edit.

`Esc` or `Enter` closes the block and moves the playhead to it. The block stays selected.

![An open block: its start and end, notes for the narrator, its text, and its speed, voice and volume](../docs/screenshots/editor.png)

The open block shows its start and end, its text and, with text to speech on, its speed,
voice and reading time. The buttons after the times move it:

- back one frame;
- to start at the playhead;
- forward one frame.

After a one-frame move, the playhead goes to the block's new start.

The × deletes it.

**Notes** sit above the text. Use them to tell the narrator something, such as how to say
a name. Text to speech doesn't read them, and they don't change the block's timing. The
list shows them in small text above each block's text, cut to one line.

| To | Press |
| --- | --- |
| Set the start or end to the playhead | `A` / `S` |
| Move the start or end by 100 ms | `Q` `W` / `E` `R` (add `Shift` for 10 ms) |
| Move the whole block by 100 ms | `,` `.` (add `Shift` for 10 ms) |
| Set the end to where the reading finishes (Write) | `Shift+V` |

On the timeline, drag a block to move it, drag an edge to change its start or end, or drag
across empty space to draw a new block. To move several at once, `Shift`+drag across them to
[tick them](#changing-several-blocks-at-once), then drag one.

## Getting around

| To | Press |
| --- | --- |
| Play or pause | `Space` |
| Move one frame | `←` `→` |
| Move 3 seconds | `Shift+←` `Shift+→` |
| Go to the previous or next block | `Alt+Shift+←` `Alt+Shift+→` |
| Step through the list | `↑` `↓` |
| Go to the start or end of the selected block | `G` / `Shift+G` |
| Go to the beginning or end of the video | `Home` / `End` (`Fn+←` / `Fn+→` on Mac laptops) |
| Go to a time | `Alt+Shift+J` |
| Search the blocks | `/` |

You can also click the timeline, or the bar under the video, to jump anywhere. Scroll the
timeline to pan.

To zoom, use − and + at the top right of the timeline, `Ctrl/Cmd`+scroll, or pinch.
**Fit** shows the whole programme. Zoomed right in, the waveform shows each sound
sharply, down to a few milliseconds.

## Floating the video

Double-click the video to float it in a window of its own. Every key still works.

![The video floating over the list and the timeline, with the spot it left saying it's floating](../docs/screenshots/floating-video.png)

- **Move it:** drag the picture, or its top bar. A click still plays or pauses.
- **Resize it:** drag any corner. The text over the video grows and shrinks with the picture.
- **Pick a size:** right-click it for 0.25×, 0.5×, 2× or 3× the video's own size, or
  **Original size**. Sizes that don't fit are greyed out. **Full screen** and **Center** are
  there too.
- **Put it back:** double-click it, close it, or double-click the spot it left.
- **On another screen:** set **Floating video** to **In its own window**, under
  **Appearance** in Settings. This needs Chrome or Edge. Other browsers float it in the tab.

## Saving

Press `Ctrl/Cmd+S` to save a **project** (`.scribecue`). It keeps everything: the blocks,
their speeds, comments, bookmarks, your settings, where you were and which video goes with it. Keep one per
programme. `Ctrl/Cmd+O` opens it again.

- **Autosave:** once a project has a file, your changes are saved to it a couple of
  seconds after you stop. If it says **autosave paused**, click it to let Scribecue save
  again.
- **A dot after the project name** means there are changes you haven't saved.
- **Save a copy** with `Ctrl/Cmd+Shift+S`, for example before a big change.
- **Open several files at once** by dragging them onto Scribecue together, such as a
  project and its video.
- **The video reopens with the project.** If you're asked, click **Reopen**. If the video
  has moved, open it again with `Ctrl/Cmd+Shift+O`.
- **File, New** starts an empty, untitled project, or the next episode. Next episode keeps
  your notes and spelling words. The project you had open isn't changed.
- **File, Add a script…** (`Alt+Shift+M`) adds episodes or other scripts to this project.
  See [Adding scripts to a project](#adding-scripts-to-a-project).
- **File, Fit to a new cut…** (`Alt+Shift+Z`) moves the blocks to match a video that was
  edited again. See [When the video is edited again](#when-the-video-is-edited-again).
- **File, Close** (`Alt+Shift+W`) closes the project and the video, for different work.
  With unsaved changes, it asks whether to save first.
- **File, Recents** (`Alt+Shift+R`) lists the last 20 projects, QC packages, recording
  files and session packages you opened or saved. Search by name, or show one kind.
- **Take a file off Recents** with its **×**, or click **Clear all**. The files themselves
  stay where they are.
- **Keep a project in Google Drive** to open it on any computer: **File, Save to Google
  Drive** (`Alt+Shift+U`). From then on, saving and autosave go there. Open it with **File,
  Open from Google Drive** (`Alt+Shift+G`). Its video can go too: see
  [The video in Google Drive](#the-video-in-google-drive).
- **A new project, with Drive connected:** the first `Ctrl/Cmd+S` asks for a name and where
  to save it. Press **Always save new projects there** to stop being asked. Change it in
  Settings, under **Google Drive**, with **Save new projects**.
- **Changed on another computer?** Scribecue checks when it opens with the project, and when
  you come back to it. It opens the newer version and says so.
- **With changes here too,** it asks. **Open the newer version** or **Keep mine**. Either
  way, this window's changes are saved beside it as "Name (2)", so nothing is lost.
- **Open a Drive project in one place at a time.** In the one you leave, use **File, Close**.
- **Rename a project in Drive** whenever you like. Scribecue keeps saving to it, under its
  new name.
- **Deleting the project you have open?** Choose **File → Close** first. Otherwise Scribecue
  saves it to Drive again, so your work isn't lost.

Saving to a file on this computer, autosave, Recents and reopening the video need Chrome or
Edge. Other browsers download a copy each time you save, and you open the video yourself. In
any browser, a project in Google Drive saves and autosaves there.

### The video in Google Drive

Add the video to a project in Google Drive, and you don't need to carry it to your other
computers.

1. Save the project to Google Drive, with its video open.
2. Click the message that offers to add the video, or choose **File, Video in Google
   Drive…** (`Alt+Shift+Y`).
3. For a large video, choose **As it is** or **Smaller (720p)**.
4. Click **Add the video**. Keep Scribecue open until it's done.

On the other computer, open the project from Google Drive, then click **Download the
video**. It downloads once, into that browser.

- **Only you can get it.** It's encrypted first, and needs your Google account.
- **Sharing the project?** Others get the video only if you send it from **Share**. That uses
  this copy, with no second upload. See [The video](SHARING.md#the-video).
- **For a narrator,** see
  [Sending through Google Drive](RECORDING.md#sending-through-google-drive).
- **A smaller copy** is quicker to move and takes less space. It has only the audio track
  you're listening to, and no subtitles. Export videos from the computer with the full one.
- **Changed the video?** Open the new one, then choose **Use this video instead**.
- **To delete only the video,** choose **Delete the video from Drive** in the same window.
  The project and its script stay. Anyone you sent it to from Share can't download it any more.
- **Deleting a project in Drive** doesn't delete its video. Delete the video first.
- **Copies of the project** share the one video, so deleting it takes it from them all.

## Comments

Comments work in Write and QC, so you can leave notes on your own script.

- **On a block:** click **Comment** in the open block.
- **At the playhead:** click the **Comments** icon at the right edge.
- **At a time:** right-click the timeline.

Add your name if you like, write the comment, then click **Post comment**. Comments save
with the project or QC package.

The [QC guide](QC.md) covers reviewing, resolving comments and returning the project.

## Bookmarks

Bookmarks are your own notes along the timeline, in Write and Transcribe: who appears when,
where an act starts, or where you left off.

![The Bookmarks list beside the video, with flags on the timeline's ruler](../docs/screenshots/bookmarks.png)

- **Add one:** press `B`. It goes at the playhead. Type a name, then press `Enter`. The
  video keeps playing.
- **See them all:** click the **Bookmarks** icon at the right edge, or press `Alt+Shift+B`.
- **Go to one:** click its time in the list, or its flag on the ruler. Hover over a flag
  to see its name.
- **Change one:** click **Edit** to change its time, name, kind or notes.

Each bookmark has a kind, with its own colour. The buttons at the top of the list show or
hide each kind.

| Kind | For |
| --- | --- |
| **Note** | Anything else |
| **Character** | Someone's first appearance, with notes on who they are |
| **Scene** | An act, a scene or an event, such as the credits |
| **Left off here** | Where to pick up next time |

Bookmarks save with the project. Others with an editing link see them too. QC packages and
recording files leave them out.

**From Frazier:** opening a Frazier `.adc` script brings its markers in as bookmarks. To add
them to a project later, click **Import from Frazier…** in the list. Markers already there
are skipped. Each one's kind is guessed from its name, such as **Left off here**. Everything
else is a **Note**.

## No-go zones

No-go zones are stretches where description can't go, such as a broadcaster's ad breaks.
Make and change them in Write and Transcribe. QC and Record mode show them, but can't change
them. Recording files take them along, so narrators' takes stay out of them too.

Blocks stop at a zone's edge. To move one past it:

- Drag it on. Once its middle passes the zone's middle, it jumps to the far side.
- With the move keys, `,` and `.`, hold the key to stop at the edge, then press it again.

It only jumps if there's room on the far side. Ticked blocks jump together.

**From a segment list:** click **File → Import no-go zones…**, or press `Alt+Shift+N`. Paste
the list the broadcaster sent, such as:

```text
Seg 1
IN: 00:00:00:00
(Description can come in after 00:00:02:00)
OUT: 00:12:30:10
(Description must conclude by 00:12:29:15)
```

Each segment is where description can go: after "come in after" and before "conclude by".
Everything outside the segments becomes a zone. Repeated segments are skipped. The window
shows the zones it found before you import them. Importing replaces any zones already there.

**On the timeline:**

| To | Do this |
| --- | --- |
| Draw a zone | `Alt`+drag across the empty lane |
| Mark one as it plays | `Alt+Enter` where it starts, then again where it ends. `Esc` drops it |
| Change one | Drag its edge, along the strip below the blocks |
| Set an edge exactly | Click the zone, put the playhead on the frame, then press `A` for the start or `S` for the end |
| Rename or delete one | Right-click it |

Blocks already in a zone keep their times. They're outlined in red, to move or shorten.

Zones save with the project. QC packages and shared projects include them. Exports leave them out.

On a share link, only people who can edit change the zones. Everyone else sees them.

## Exporting

When the script is finished, or to share it with someone who doesn't use Scribecue:

1. Click **File**, then **Export…**, or press `Alt+Shift+E`.
2. Pick a file. They're grouped by who they're for.
3. Click **Export**, or press `Enter`. Double-clicking a file works too.

![The Export window, grouped by who the file is for](../docs/screenshots/export.png)

- **Script as SRT** (`Ctrl/Cmd+E`).
- **Script as WebVTT** (`Ctrl/Cmd+Shift+E`). This also keeps each block's speed, voice and
  sounds-like words.
- **Script as Excel:** a spreadsheet with a row for each block: its number, start and end
  timecodes, text and notes. The sheet is named for the voice's language, such as
  **Script – English**.
- **Description track:** all the readings as one WAV or MP3 file, in Write mode with a
  [Piper](VOICES.md#piper-voices), [Kokoro](VOICES.md#kokoro-voices), [Google](VOICES.md#google-cloud-voices)
  or [Amazon Polly](VOICES.md#amazon-polly-voices) voice.
- **Full mix:** the programme's sound with the readings, the programme lowered under each
  one, as one WAV or MP3 file. See [Exporting the full mix](WRITING.md#exporting-the-full-mix).
- **DAW markers:** a WAV to record and place lines in another program. See below.
- **Video with subtitles:** a copy of the video, as an MP4, with the script and the
  timecode on the picture. The script looks as it does over the video in Scribecue. Pick
  a resolution: Original, 480p, 720p or 1080p. Only those smaller than the video show. This
  needs [ffmpeg in Docker](INSTALL.md#the-full-mix-in-the-video-ffmpeg). Without it, you
  get the script and an ffmpeg command to [run yourself](#running-ffmpeg-yourself).

### DAW markers

The WAV plays a tone while each block lasts, and is silent between them. Drop it at the
start of a project in your DAW, and each block's text names its place.

| Blocks as | What you get | Works in |
| --- | --- | --- |
| **Markers** | A marker at each block's start | Logic Pro |
| **Regions** | A region from each block's start to its end | Reaper |

`Ctrl/Cmd+O` opens SRT and WebVTT scripts too, and Frazier's `.adc` scripts.

## Checking spelling and grammar

Scribecue checks the script when you export it, as a file, a package or audio. If something
looks wrong, it lists it first. Fix it, or choose **Export anyway**.

To check without exporting, choose **Export → Check spelling and grammar**, or press
`Alt+Shift+K`.

![The spelling check, suggesting colors for colours in block 2](../docs/screenshots/spelling-check.png)

| Button | What it does |
| --- | --- |
| A suggestion | Changes the text. A misspelled word changes everywhere it's used. `Ctrl/Cmd+Z` undoes it. |
| **Go to block** | Closes the list and selects the block. |
| **Ignore** | Hides it until you open another project. |
| **Add to project** | Accepts a name or term. It's saved with the project. |

- **Names:** capitalised words in your [AI notes](AI.md#what-it-does) and words with a
  sounds-like count as right.
- **Exporting again:** you're only asked about new problems.
- **Harder mistakes:** the check works offline, but it only catches simple grammar.
  [Check with AI](AI.md#what-it-does) goes further.
- **In QC mode:** it lists problems but can't change text. Go to the block to comment.
- **Settings:** under Editing, turn off **Check before exporting**, or choose American,
  British or Canadian **Spelling**. Speech to text and AI help use it too.
- **Other languages:** the check is English only, so turn it off for them.

## Which file to send

Your project is your master copy, so keep it. The other files are made for one person and one job.

| Sending to | Send | Make it with |
| --- | --- | --- |
| A reviewer, for a text to speech review | [QC package](QC.md#make-a-portable-qc-package) (`.scribecueqc`) | **Export → QC package** |
| A reviewer, for a recorded mix | Project (`.scribecue`) and a review mix | `Ctrl/Cmd+S` |
| The writer, after a review | The package or project you were sent, saved with your review | `Ctrl/Cmd+S` |
| A narrator | [Recording file](RECORDING.md#making-the-recording-file) (`.scribecuerec`) | **Export → Recording file** |
| Your other computer, partway through recording | [Session package](RECORDING.md#moving-to-another-computer) (`.scribesession`) | **Export → Session package** |
| A mixer | [Narration WAV](MIXING.md#the-narration-wav), or a Narration zip with alts | **Export**, in Record mode |
| Someone using another tool | SRT, WebVTT or Excel | **Export** |

- **Send the video too.** Reviewers and narrators need their own copy. A
  [shared project](SHARING.md#the-video) can carry it, and so can a recording file
  [sent through Google Drive](RECORDING.md#sending-through-google-drive).
- **Narrating your own script?** You don't need a recording file. Pick **Record** on the mode switch.
  See [Recording your own script](RECORDING.md#recording-your-own-script).

## See the dialogue on the timeline

If a video has subtitles, a **dialogue lane** appears under the blocks. It shows when people
speak and how long each gap is, so you can see where description fits.

![The timeline with lines of dialogue under the blocks, and the length of each gap between them](../docs/screenshots/dialogue-lane.png)

| To do this | Do this |
| --- | --- |
| Jump to the next or previous free gap | Press `D` or `Shift+D` |
| Fill the gap with a new block | Press `Shift+N`, or double-click the gap |
| Jump to a block over dialogue | Press `U` or `Shift+U` |
| Move the playhead | Click the lane. Clicking a line also selects it, to [fix it](#fixing-the-lane) |
| Pick other subtitles, or turn the lane off | Use **Dialogue** under the video |
| Use a subtitle file (SRT or WebVTT) | Pick **Load a subtitle file…** in **Dialogue** |
| Get subtitles from OpenSubtitles | Pick **Search OpenSubtitles…** in **Dialogue**, or press `Alt+Shift+O` |
| Find the dialogue in a video with no subtitles | Pick **Find dialogue with speech to text…** in **Dialogue**, or press `Alt+Shift+L` |

- **A free gap has room for a block.** `D` skips gaps that are already filled, and
  stretches under 1.5 seconds.
- **`Shift+N` starts at the playhead.** If you've just pressed `D`, that's the start of the gap.
- **Over dialogue is a warning, not an error.** A block over dialogue has a yellow line
  under it on the timeline. The list and editor say so too. With text to speech on, this
  goes by the reading, not the block's length. It shows in Write and QC.
- **Timing is close, not exact.** Subtitles often stay up a little after the words end.
  Check with the waveform.
- **An MKV's subtitles can take a while the first time.** They load while the video is
  paused, so it plays smoothly. After that they show straight away.
- **Only the words count as speech.** Subtitles for deaf viewers also note sounds, such as
  `[door slams]`, and song lyrics between ♪. The lane leaves them out, along with speaker
  names such as `JOHN:`.
- **Picture subtitles can't be read.** Blu-ray and DVD subtitles are images. They show in
  the list, greyed out. Load a subtitle file, or search OpenSubtitles, instead.
- **The lines stay in this browser.** Your changes to them are saved in the project. Neither is
  exported.

### Fixing the lane

Subtitles and speech to text aren't always right. Song lyrics can show as speech, a word can be
misheard, or a line can start before anyone speaks. Click a line on the lane to select it, then:

| To do this | Do this |
| --- | --- |
| Take the line out, such as lyrics | Press `Del` |
| Correct its words | Double-click it, or press `Enter`. Type, then press `Enter`, or `Esc` to cancel |
| Trim its start or end | Drag either end, or press `A` / `S` to set it to the playhead |
| Nudge it | `Q` `W` for the start, `E` `R` for the end, `,` `.` to move it (with `Shift`: 10 ms) |
| Go to its start or end | Press `G` or `Shift+G` |
| Let go of it | Press `Esc`, or click a block |
| Put back every line from these subtitles | Pick **Put back the original lines** in **Dialogue** |

- **The keys work on the line while it's selected.** Selecting it closes the block you were on.
- **Each set of subtitles keeps its own changes.** Switch to another and back, and they return.
- **`Ctrl/Cmd+Z` undoes a change**, as for blocks.
- **Zoom in to drag a line you haven't selected.**

### No subtitles?

Try OpenSubtitles first. It's quicker, and its subtitles are written by people.

1. Pick **Search OpenSubtitles…** in **Dialogue**, under the video.
2. Check the title, and the season and episode or year. They're filled in from the file name.
3. Click **Search**, then **Use** next to the one you want.

- **It needs your own free key.** [Get one](https://www.opensubtitles.com/en/consumers), and
  paste it in the window, or in Settings → **AI help**.
- **"Fits this file" means it was timed for your exact file.** Others may be for another
  release, and drift. Check them against the sound.
- **You get a few downloads a day.** Sign in to your OpenSubtitles account in Settings →
  **AI help** for more. Your password isn't kept.
- **Only the search goes to OpenSubtitles:** the title, season, episode, year, language and
  a short code worked out from your video file. The video itself stays on your computer.

Nothing on OpenSubtitles? Speech to text can listen to the programme and make the lane from what's said.

1. Pick **Find dialogue with speech to text…** in **Dialogue**, under the video.
2. Choose where it listens:
   - **On this computer:** [Whisper](TRANSCRIBING.md#speech-to-text-with-whisper). Nothing
     leaves your computer. A film can take from a few minutes to over an hour.
   - **With OpenAI:** quicker, with slightly tighter timings. It uses an OpenAI key saved in
     [AI help](AI.md#connecting-a-provider), even if you write with another provider. It
     sends the programme's audio to OpenAI, and costs about 36 cents an hour of programme.
3. Click **Find dialogue**. Progress shows under the header, with **Stop**. You can keep
   working.

- **The lane fills in as it goes.** Past where it's got to, there are no gaps yet.
- **Stop keeps what's found.** Find dialogue again to carry on.
- **Check it against the sound.** Speech to text can miss speech under music, and
  sometimes hears words that aren't there.
- **It's kept for the video.** You can switch to it again in **Dialogue**.

## Files with several audio tracks

If a file has more than one audio track, such as the original mix and a description mix,
an **Audio** picker appears under the video. The file's default track plays first.
`T` / `Shift+T` switch tracks.

The first time you use a track, the video goes silent until **Getting the sound ready**
finishes. After that, switching to it is instant until you close the video.

## Changing several blocks at once

1. Click **Select**, next to the search box. Each block gets a tick box.
2. Click blocks to tick them. `Shift`+click ticks every block in between.
3. Pick what to do in the bar under the search, or drag them on the timeline.

`Ctrl/Cmd`+click or `Shift`+click a block, in the list or on the timeline, starts ticking
without **Select**.

On the timeline, `Shift`+drag across empty space to tick every block it crosses. Ticked
blocks show a tick there. Drag any of them to move them all. Click empty space to untick them.

To tick with a plain drag instead, choose **Ticks blocks** under **Dragging across the empty
timeline** in **Settings → Editing**. `Shift`+drag then draws a block.

The move keys, `,` and `.`, also move all the ticked blocks. So do `Alt+Shift+←` and `Alt+Shift+→`, a frame at a time.

However you move them, they keep their gaps and stop short of blocks that aren't ticked.

| Button | What it does |
|---|---|
| **All** / **None** | Tick every block the list shows, or none. Search first to tick only matching blocks. |
| **Replace…** | Find and replace text in the ticked blocks. |
| **Move…** | Move them earlier or later by an amount you type. |
| ◀ ▶ | Move them one frame back or forward. |
| **Voice…** | Give them a text to speech voice. |
| **Extended** | Make them pause the video while they're read, or stop. |
| **Delete…** | Delete them, after asking. `Del` does the same. |

`Ctrl/Cmd+Z` undoes any of these. **Done** or `Esc` stops ticking.

## Adding scripts to a project

Use this to bring blocks from other scripts into this one. For example:

- Episodes written one at a time, for a version that joins them into one.
- Opening or end credits that are described the same way every episode.

1. Open the video, and the project if there is one.
2. Click **File**, then **Add a script…** (`Alt+Shift+M`). Choose one or more files.
   With Google Drive connected, the window opens first: click **From this computer…** or
   **From Google Drive…**.
3. To add only some blocks, click **Choose blocks…** and untick the rest.
4. Give each a start: where its time 0 falls in this video. With blocks chosen, it's where
   the first one lands.
5. Click **Add**.

| To start it | Do this |
|---|---|
| At a time | Type it, such as `00:42:10:00`. |
| Where the video is | Click **Playhead**. |
| Straight after the blocks before it | Click **After the last block**. This is where it starts at first. |

- **What comes in:** SRT, WebVTT, `.adc` and Scribecue projects. A project also brings its
  bookmarks, comments, scenes and spelling words.
- **Choosing blocks:** click one to tick or untick it. Shift+click does a run. The chosen
  blocks keep their spacing, and only the bookmarks, comments and scenes between them come along.
- **Credits that start at a different time each episode:** play to where they start, then
  click **Playhead**.
- **From Google Drive:** you can add projects you saved there. Scripts such as SRT can't be
  added from Drive: download them first.
- **Opening and end credits from one file:** add it twice. Choose the opening in one, the
  end in the other, and give each its own start.
- **What stays behind:** a project's recordings, takes and QC history, which belong to its own
  video. Its voice and base speed too: the added blocks use this project's.
- **A bookmark marks where each script starts,** named after its file.
- **The added blocks stay ticked.** Delete or move what the video leaves out, as in
  [Changing several blocks at once](#changing-several-blocks-at-once).
- **Blocks that land on others** are added anyway. A message says how many.
- `Ctrl/Cmd+Z` takes it all back.

## When the video is edited again

Scribecue can move your blocks to match a new cut. It finds each scene by its sound.

1. Open the project with its old video.
2. Click **File**, then **Fit to a new cut…** (`Alt+Shift+Z`).
3. Next to **New version**, click **Choose…** and pick the new video. Then click **Compare**.
4. Read the list of what to check. Nothing has moved yet.
5. Click **Fit the script**. The blocks move, and the new video opens.

The **Bookmarks** drawer opens with one for each thing to check:

| Bookmark | What it means |
|---|---|
| **Check block 12** | The cut goes through the block, or the scene or sound under it changed. |
| **Cut: was block 12** | Its scene is gone, so the block was taken out. Its words are in the notes. |
| **New in this cut** | A scene that wasn't in the old version, which may need describing. |

- **Opened the new video already?** Choose the old one next to **Old version**. The open video
  becomes the new version.
- **Bookmarks, comments, no-go zones and scenes** move too. So does a dialogue lane from a
  subtitle file or speech to text.
- **The narrator's takes** move with their blocks when you send a new recording file.
- **A change to the picture alone** doesn't show, because only sound is compared. Watch it
  through once.
- **It can't match** a version at another speed or in another language.
- `Ctrl/Cmd+Z` puts the blocks back. Then open the old video again.

## Other handy features

- **Timecode:** times show as `hh:mm:ss:ff`, in frames at the video's own frame rate.
  29.97 and 59.94 fps videos use drop-frame timecode (`hh:mm:ss;ff`). Exported scripts
  use the usual milliseconds.
- **Waveforms are kept** in your browser, so reopening a video, even after a reload, shows
  its waveform straight away. The 20 used most recently are kept.
- **A new video's waveform builds as you work.** It slows down while the video plays, and
  waits while you jump, so the video comes first.
- **Copy a timecode:** click the clock under the video.
- **Time remaining:** click the total length, next to the clock.
- **Find and replace:** `Alt+Shift+F` changes text in every block at once, such as a
  character's name. To change only some blocks, see below.
- **Quick navigation:** `Shift+F`.
- **Video on the left:** in **Settings**, **Appearance**, set **Video side** to **Left**.
- **Side panels:** Comments, Bookmarks and AI help open from the icons at the right edge.
  Point at one for its name. Click it again to close it.
- **Resize the video:** drag the bar between the list and the video. Drag it to the edge
  to hide the list. Double-click it for the usual width. Typing in a block or pressing `/`
  brings a hidden list back. With the Burnt in style, the text over the video keeps its size
  against the picture.
- **Resize the timeline:** drag the bar above it. Double-click it for the usual height.
- **Window size:** Scribecue needs a window at least 720 × 500 px inside the browser. In a
  smaller one, a message says so. Zoom the page out (`Ctrl/Cmd+−`) to make room, such as in
  split screen.
- **Short windows:** the timeline starts smaller, and the header and footer get slimmer, so
  the video keeps some room.
- **Player controls:** the buttons under the video. Hover over one to see its key.
- **Hide the text over the video:** click the last player control, or press `Shift+C`. Click
  it again to bring the text back. Exports aren't affected.
- **The tour and the loop:** **Take the tour** and **Show the loop**, in the shortcuts
  overlay (`?`), show them again.
- **What's new:** after an update, a window lists what changed. In the web version, click
  the version number in the bottom right to see it again.
- **Screen readers:** messages are read out as they appear, and the block list reads block
  by block. The open block's fields come straight after the list. Keys are read as words,
  such as "Shift", not as symbols. With NVDA or JAWS, single-letter keys such as `H` may
  need focus mode.

## What your computer needs

| | Enough | Better |
|---|---|---|
| **Computer** | A laptop or desktop from about 2016 on, with a keyboard | Anything from the last few years |
| **Memory** | 4 GB | 8 GB, for Piper voices or speech to text in the browser |
| **Browser** | Chrome or Edge, kept up to date | |

Phones and tablets aren't supported. Running Scribecue yourself with Docker needs a little
more: see [what you need](INSTALL.md#what-you-need).

## On a slower computer

If the video is slow to start or to jump, or stutters:

- **Use a smaller copy of the video to write with,** such as 720p instead of 1080p or 4K.
  The timings are the same, so the script works with the full-size video too.
- **Use Chrome or Edge.** Chromium, especially on Linux, often can't use the computer's
  graphics chip to play video, and some builds [can't play MP4](#if-a-video-wont-play).
- **Prefer a file with only the description mix,** if you have one. With several audio
  tracks, Scribecue plays the chosen track alongside the video, which is more work.
- **Press play once.** **Loading…** next to the clock means it's getting ready.
  **Seeking…** means it's finding the place you jumped to.
- **Still slow?** [Report it](TROUBLESHOOTING.md#reporting-a-problem) with the diagnostics
  from Settings. They show how playback is going on your computer.

## Supported files

| | Supported |
| --- | --- |
| **Projects** | `.scribecue` and `.scribecueqc`, to open and save |
| **Recording** | `.scribecuerec` and `.scribesession`, to open |
| **Scripts** | SRT and WebVTT, to open and export; Frazier's `.adc`, to open |
| **Video and audio** | MP4, MOV, M4A, MKV, WebM and WAV |
| **TS, M2TS, AVI, WMV, MPG** | Browsers can't open these. See [If a video won't play](#if-a-video-wont-play) |
| **Very large files** | Fine for MP4, MOV, M4A, MKV, WebM and WAV. Other formats need to be under 2 GB |
| **AC-3, E-AC-3 audio** | Work, after a short wait the first time. See [If a video has no sound](#if-a-video-has-no-sound) |
| **DTS, TrueHD audio** | The picture plays with no sound or waveform. See [If a video has no sound](#if-a-video-has-no-sound) |

### Running ffmpeg yourself

Without ffmpeg in Docker, some exports end with an ffmpeg command. **Don't have ffmpeg?**
under the command shows how to install it on your system.

1. Install ffmpeg once, in a terminal:

   | System | Command |
   |---|---|
   | Windows | `winget install --id Gyan.FFmpeg -e`, then open a new terminal |
   | Mac | `brew install ffmpeg`, which needs [Homebrew](https://brew.sh) |
   | Linux | `sudo apt install ffmpeg`, or your system's package manager |

2. Put the files Scribecue saved in the folder with the video. Your browser probably saved
   them in Downloads.
3. Open a terminal in that folder:

   | System | How |
   |---|---|
   | Windows | In File Explorer, right-click an empty space in the folder, and choose **Open in Terminal**. |
   | Mac | In Finder, right-click the folder, and choose **New Terminal at Folder**. |
   | Linux | In your file manager, right-click the folder, and choose **Open in Terminal**. |

4. Copy the command from Scribecue, paste it in the terminal and press Enter.

To skip the terminal, run Scribecue with [ffmpeg in Docker](INSTALL.md#the-full-mix-in-the-video-ffmpeg),
and it makes the file for you.

### If a video won't play

Some builds of Chromium, mostly on Linux, can't play H.264 video or AAC sound, which most
MP4 files use. Scribecue tells you when it starts, and again when you open a file it
can't play.

- **Use Chrome or Edge,** which play them.
- **Or open a WebM copy,** which every browser plays. If you run Scribecue with
  [ffmpeg in Docker](INSTALL.md#the-full-mix-in-the-video-ffmpeg), choose
  **Make a copy that plays** and Scribecue makes one, opens it and downloads it for you.
- **Keep the copy with the project.** Your timings work with the original video too.

**TS, M2TS, AVI, WMV, MPG:** browsers can't open these, so changing browser won't help. TV
recordings are often like this. Make an MP4 copy with [ffmpeg](https://ffmpeg.org/):

```bash
ffmpeg -i "Film.m2ts" -map 0:v:0 -map 0:a:0 -c:v copy -c:a aac -b:a 192k -movflags +faststart "Film.mp4"
```

- This keeps the picture as it is, and the first audio track.
- If the copy shows no picture, change `-c:v copy` to `-c:v libx264`. It takes longer.

### If a video has no sound

**After switching tracks, or with AC-3 and E-AC-3:** wait for **Getting the sound ready**
over the video to finish. It can
take a few minutes for a long film.

Scribecue keeps AC-3 and E-AC-3 sound for the last three videos, so they open straight away
next time.

**DTS and TrueHD:** most browsers can't play these. Scribecue tells you when you open a file
like this.

- **With [ffmpeg in Docker](INSTALL.md#the-full-mix-in-the-video-ffmpeg),** choose **Make a
  copy that plays**. The picture stays as it is.
- **Otherwise,** open a copy with AAC sound.

### If the picture freezes

If the picture sticks or flashes green while the sound carries on, the graphics chip or its
driver is probably failing to play the video. Jumps can also take many seconds. It's most
likely on Linux.

Turn off the graphics chip for video:

1. Open `chrome://flags` in Chrome, Edge or Chromium.
2. Find **Hardware-accelerated video decode** and set it to **Disabled**.
3. Click **Relaunch**, then try the same place in the video.

To try it once first, start the browser from a terminal with
`--disable-accelerated-video-decode`.

Still happening? Play the same place in VLC. If it's wrong there too, the file may be damaged.
