# Transcribing audio description

Turn audio description that's already recorded into a timed script: one block for each
line the narrator speaks. You mark each line by holding `H` while the narrator speaks, and
speech to text can type it for you.

## Contents

- [Before you start](#before-you-start)
  - [Transcribe mode](#transcribe-mode)
  - [Opening the programme](#opening-the-programme)
  - [Choosing the description track](#choosing-the-description-track)
- [The transcribing loop](#the-transcribing-loop)
- [Marking lines with H](#marking-lines-with-h)
  - [The reaction offset](#the-reaction-offset)
  - [Starting from pause](#starting-from-pause)
  - [Gaps and overlaps](#gaps-and-overlaps)
- [Speech to text with Whisper](#speech-to-text-with-whisper)
  - [Setting it up](#setting-it-up)
  - [Using OpenRouter instead](#using-openrouter-instead)
  - [Using it](#using-it)
  - [Transcribing again, and empty blocks](#transcribing-again-and-empty-blocks)
  - [Transcribing the whole programme](#transcribing-the-whole-programme)
  - [What Whisper gets wrong](#what-whisper-gets-wrong)
  - [The web version and Docker compared](#the-web-version-and-docker-compared)
- [Checking and fixing](#checking-and-fixing)
  - [Hearing a block again](#hearing-a-block-again)
  - [Fixing the timing](#fixing-the-timing)
  - [Splitting, merging and deleting](#splitting-merging-and-deleting)
  - [A last pass](#a-last-pass)
- [Saving and handing it over](#saving-and-handing-it-over)
- [Keys for transcribing](#keys-for-transcribing)
- [Privacy](#privacy)
- [If something goes wrong](#if-something-goes-wrong)

## Before you start

### Transcribe mode

Pick **Transcribe** with the switch next to the Scribecue name, at the top left.

### Opening the programme

Open the video or audio file with `Ctrl/Cmd+Shift+O`, or drop it on the video. The
waveform along the timeline shows where the narration is, which helps you find the next
line.

### Choosing the description track

If the file has more than one audio track, an **Audio** picker appears under the video.
The file's default track plays first, which is usually the original mix. Press `T` to
switch to the description track.

The best track to work from is **narration only**, if your file has one: the waveform
shows exactly where each line is, and speech to text hears only the narrator. Most files
only have a **mix**, with the narration on top of the programme's sound, which works too. If
the original sound is there as well, Scribecue can [find every line for
you](#transcribing-the-whole-programme).

## The transcribing loop

Repeat through the programme:

1. **Play to the next line** with `Space`.
2. **Mark it.** Hold `H` while the narrator speaks, and let go when they stop. A block
   opens for typing.
3. **Type it**, or with speech to text on, check the text that's filled in.
4. **Carry on.** `Enter` or `Esc` closes the block, and playback carries on.

## Marking lines with H

![Hold-to-mark: a dashed block grows on the timeline while H is held](../docs/screenshots/hold-to-mark.png)

While you hold `H`, a dashed block grows on the timeline. When you let go, it becomes a
block. If the video was paused, holding `H` starts it.

### The reaction offset

You press a moment after the narrator starts, and let go a moment after they stop. So
both edges of a block move back by a **reaction offset**, 200 ms to begin with.

- `Shift+H` changes it, and `H −200ms` under the video shows it.
- **Blocks start late,** after the sound begins? Raise it. **Early?** Lower it.

### Starting from pause

Pause just before a line, then hold `H`, and the block starts exactly where you paused,
with no offset. Use `←` `→` to find the spot one frame at a time.

### Gaps and overlaps

Blocks never overlap: a new block is trimmed to fit its gap. A hold shorter than a quarter
of a second is ignored.

## Speech to text with Whisper

Speech to text types each line you mark. You still time those blocks yourself, unless your
file lets it [transcribe the whole programme](#transcribing-the-whole-programme). It uses
[Whisper](https://github.com/openai/whisper), an open-source model that runs on your
computer. For marked blocks, you can [use OpenRouter instead](#using-openrouter-instead).

It's used in Write mode too:

- [Draft the script](AI.md#drafting-the-whole-script) listens for speech the subtitles miss.
- For a video with no subtitles, it can [find the dialogue](GETTING-STARTED.md#no-subtitles).
- In Record mode, it can [check the words](RECORDING.md#checking-the-words) in your takes. In Write and QC, it can check
  a narrator's WAV.

### Setting it up

Open **Settings → Transcribing**, or press `Alt+Shift+H`.

- **In the web version,** click **Download Whisper**. It's 166 MB, downloaded once, and
  then works offline.
- **With Docker,** add the Whisper container. See
  [Speech to text](INSTALL.md#speech-to-text-whisper).

Then tick **Fill in blocks as I mark them**. `STT` shows under the video while it's on.
It spells as chosen under **Spelling**, in Settings under Editing.

### Using OpenRouter instead

A bigger model, online, can type your marked blocks. It's told how your project spells its
names, and it suits a slower computer.

1. In **Settings → Transcribing**, choose **With OpenRouter**.
2. Paste an [OpenRouter key](https://openrouter.ai/settings/keys). If you use OpenRouter for AI
   help or finding dialogue, it's there already.
3. Tick **Fill in blocks as I mark them**. `STT ONLINE` shows under the video while it's on.

- **What's sent:** the audio of each block you mark, and the project's names. They go to
  OpenRouter, then to OpenAI. Don't use it for a programme you mustn't share.
- **What it costs:** about 27 cents for an hour of narration. **Transcribe empty blocks** shows
  the cost before you start.
- **Names** come from the project's [characters](AI.md#characters) and the words its spelling check
  accepts. Add them first.
- **Checking takes, and listening for AI drafts,** still use Whisper on your computer.

### Using it

Mark a line with `H` as usual. When you let go, the block shows "Transcribing…", and a
moment later the text appears. Fix anything wrong, then press `Enter` or `Esc`.

- If you start typing first, your text is kept.
- Silence comes back empty, not as made-up words.
- `Ctrl/Cmd+Z` takes the text out again.

### Transcribing again, and empty blocks

- **`Alt+Shift+T`** transcribes the selected block again, for example after you change its
  timing.
- **Transcribe empty blocks**, in the Transcribing settings, fills in every block with no
  text yet. Blocks with text are never touched.

**A fast way to work:** turn speech to text off, mark the whole programme with `H` without
stopping, then click **Transcribe empty blocks** and check them all in one pass.

### Transcribing the whole programme

If your file has the described mix on one track and the original sound on another, Scribecue
can find every line for you. It compares the two tracks. Where the described mix has something
extra, the narrator is speaking.

1. Set up speech to text first, as above.
2. In **Settings → Transcribing**, click **Transcribe the whole programme…**.
3. Check the **Described mix** and **Original sound** are the right way round.
4. Choose **All of it**, or **From the playhead** to carry on from where you left off.
5. Click **Transcribe**. Progress shows under the header, with **Stop**. You can keep working.
6. Play through, and check every block.

- **It checks the tracks match first.** If they don't, it says why and adds nothing. They need
  the same cut of the programme.
- **Stereo and 5.1** can be compared with each other. AAC, AC-3 and E-AC-3 work, but DTS and TrueHD
  don't: convert those first.
- **If they were mixed differently,** it warns you and offers **Try anyway**. Some blocks may be
  wrong or missing.
- **Blocks you have already** stay as they are.
- **Lines close together,** less than about half a second apart, can come out as one block.
  `X` splits them.
- **`Ctrl/Cmd+Z`** takes out everything it added.
- **If you stop while it's typing,** the blocks stay. **Transcribe empty blocks** does the rest.
- **The comparing** always happens on your computer. With OpenRouter chosen, only the audio of
  the blocks it makes is sent.

### What Whisper gets wrong

It's good with clear narration, but check every line. Watch for:

- **Names,** spelled the way they sound. Search for each one with `/` when you're done.
  [OpenRouter](#using-openrouter-instead) can be told them.
- **Other voices.** On a mix track, a character speaking under the narration can end up
  in the text. Delete the extra words, or tighten the block and press `Alt+Shift+T`.
- **Spelling.** Whisper writes American spelling. Choose British or Canadian **Spelling**,
  in Settings under Editing, for colour, grey, centre and the like.
- **Short words run together,** such as "slide to" for "slides a".
- **Other languages.** Only English is understood, unless you use a different model with
  Docker.

### The web version and Docker compared

| | Web version | Docker |
| --- | --- | --- |
| Model | Whisper `base.en` | Whisper `small.en`, about three times bigger, and more accurate |
| Setup | A 166 MB download into the browser, once | The Whisper container, about 1.6 GB, built once |
| Time per line | About a second on a computer with a graphics chip the browser can use; several seconds without one | About a second, on the processor |
| Other models | No | Yes, with `WHISPER_MODEL` in `.env` |

## Checking and fixing

### Hearing a block again

- **`L`** loops the block under the playhead, or the selected one. Press `Enter` to type
  while it repeats, and `Esc` when you're done, and the loop stops. Press `L` again to stop
  it without editing.
- **`Shift+Space`** plays just the selected block, once.
- **`O`** turns on a loop that stays on until you turn it off.
- **Replay** (`Shift+L`) goes back to a block's start when you close it, so you hear
  every line again as you go. It's on unless you turn it off.
- **Lead-in** starts all of these a few seconds before the block, so you hear what leads
  into it. Set it in Settings, under Editing. At 0, they start at the block.

### Fixing the timing

| To | Press |
| --- | --- |
| Set the block's start or end to the playhead | `A` / `S` |
| Move the start by 100 ms | `Q` (earlier) / `W` (later), with `Shift` for 10 ms |
| Move the end by 100 ms | `E` (earlier) / `R` (later), with `Shift` for 10 ms |
| Move the whole block by 100 ms | `,` / `.`, with `Shift` for 10 ms |
| Move the whole block by one frame, while typing | `Alt+Shift+←` / `Alt+Shift+→` |
| Type exact times | `Tab` from the text to the start and end |
| Drag a block, or its edges | Mouse, on the timeline |

`G` and `Shift+G` go to the block's start or end, to check an edge against the waveform.

### Splitting, merging and deleting

- **`X`** splits the block at the playhead, for two lines you marked as one. The words
  split about where the narrator has got to, or at the end of a sentence close by.
- **`Ctrl/Cmd+Enter`**, while typing, splits the words exactly at the text cursor. The time
  splits at the playhead, or is worked out from the words if the playhead isn't in the block.
- A message says which word it split after. If that's wrong, `Ctrl/Cmd+Z` undoes it.
- **`M`** merges the selected block with the next, for one line you marked as two. The
  next block's words follow on as another sentence.
- **`Delete`**, or the **×** at the end of its row in the list, deletes a block, and
  `Ctrl/Cmd+Z` brings it back. `Alt+Shift+D` asks first.

### A last pass

Once the whole programme is marked:

1. Go back to the beginning with `Home` (`Fn+←` on Mac laptops).
2. Turn on **Follow** with `F`, so each block is selected as it plays.
3. Play through, reading along. Pause and fix anything that's off.
4. Search the list with `/` for names, and look down it for blocks still marked `(empty)`.

## Saving and handing it over

- **Save** a project with `Ctrl/Cmd+S`, and open it next time with `Ctrl/Cmd+O`.
  Or drag the project and its video onto Scribecue together.
  [Saving](GETTING-STARTED.md#saving) has the details.
- **Hand it over** with **File → Export…**: **Script as SRT** (`Ctrl/Cmd+E`), **Script
  as WebVTT** (`Ctrl/Cmd+Shift+E`) or **Script as Excel**.

## Keys for transcribing

| Key | What it does |
| --- | --- |
| `Space` | Play / pause |
| Hold `H` | Mark a block while the narrator speaks |
| `Shift+H` | Change the reaction offset |
| `T` / `Shift+T` | Next / previous audio track |
| `Enter` / `Esc` | Close the block and carry on playing |
| `L` | Loop this block while you type |
| `Shift+L` | Replay: back to a block's start after editing it, on / off |
| `Shift+Space` | Play the selected block |
| `Alt+Shift+T` | Transcribe the selected block again |
| `Alt+Shift+H` | Speech to text settings |
| `A` / `S` | Set start / end to the playhead |
| `Q` `W` / `E` `R` | Move the start / end by 100 ms (`Shift`: 10 ms) |
| `X` / `M` | Split at the playhead / merge with the next block |
| `Ctrl/Cmd+Enter` | Split at the text cursor, while typing |
| `←` `→` | One frame back / forward |
| `Alt+Shift+←` `Alt+Shift+→` | Start of this block, then the previous / the next block |
| `/` | Search the blocks |
| `B` | [Bookmark](GETTING-STARTED.md#bookmarks) the playhead, such as where you left off |

To change them, see [Changing shortcuts](SHORTCUTS.md#changing-shortcuts).

## Privacy

Your video, audio and script stay on your computer. Whisper runs in your browser, or in a
container with no internet access. If you choose OpenRouter, the audio of each block you mark
and the project's names are sent to it.

## If something goes wrong

- **I can't hear the narration:** press `T` to switch audio tracks, and check the **Audio**
  picker under the video.
- **Blocks start or end a little late or early:** change the [reaction
  offset](#the-reaction-offset) with `Shift+H`.
- **"Can't play track 2 on its own":** the browser can't play that track's format by
  itself, such as Vorbis. Its waveform still shows. Choose another track, or convert the
  file.
- **No sound or waveform:** the audio is DTS or TrueHD, which most browsers can't decode.
  Speech to text can't read it either. See
  [If a video has no sound](GETTING-STARTED.md#if-a-video-has-no-sound).
- **STT doesn't show, or Settings says Whisper isn't ready:** in the web version,
  download it in Settings, under Transcribing; with Docker, check that `COMPOSE_PROFILES` in `.env`
  includes `whisper`, then run `docker compose up -d --build`. The container takes a few
  seconds to start.
- **"No words heard":** the block is silent or very quiet on the chosen
  track. Check you're on the description track, and that the block covers the narration.
- **Transcribing is slow in the web version:** the browser can't use a graphics chip, so
  Whisper runs on the processor. Try Chrome or Edge, use the Docker version, or choose
  [OpenRouter](#using-openrouter-instead).
- **"OpenRouter didn't accept the key":** paste it again in **Settings → Transcribing**. If you
  chose not to have keys remembered, it's needed in each new tab.
- **The sound stutters or stops while transcribing, in Firefox:** use Chrome or Edge.
  Reopening the tab brings the sound back.

Found a problem that isn't here? [Report it](TROUBLESHOOTING.md#reporting-a-problem),
with the diagnostics from Settings.
