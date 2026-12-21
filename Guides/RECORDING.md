# Recording narration

A narrator can record your script in Scribecue, block by block, against the video. So can
you, if you narrate your own. The mixer gets one WAV file that lands at the right timecode by
itself.

The narrator can't change the script or the timings. Nothing is processed: the takes are
raw, for the mixer to work with.

## Contents

- [How it works](#how-it-works)
- [Recording your own script](#recording-your-own-script)
- [Making the recording file](#making-the-recording-file)
  - [Sending through Google Drive](#sending-through-google-drive)
- [Recording](#recording)
  - [Before you start](#before-you-start)
  - [A file sent through Google Drive](#a-file-sent-through-google-drive)
  - [Recording a block](#recording-a-block)
  - [Slots and no-go zones](#slots-and-no-go-zones)
  - [Sound cues](#sound-cues)
  - [Extended blocks](#extended-blocks)
  - [Levels](#levels)
  - [Takes](#takes)
  - [Takes from another DAW](#takes-from-another-daw)
  - [Checking the words](#checking-the-words)
  - [Punching in](#punching-in)
  - [Editing a take](#editing-a-take)
  - [Keeping takes in sync](#keeping-takes-in-sync)
  - [Exporting the narration](#exporting-the-narration)
- [Pickups](#pickups)
  - [Asking for pickups](#asking-for-pickups)
  - [Recording pickups](#recording-pickups)
- [Alts](#alts)
- [For the mixer](#for-the-mixer)
- [Checking the narration](#checking-the-narration)
  - [An extended video for the narration](#an-extended-video-for-the-narration)
- [Where takes are kept](#where-takes-are-kept)
  - [Takes in Google Drive](#takes-in-google-drive)
  - [Moving to another computer](#moving-to-another-computer)
  - [Deleting takes](#deleting-takes)

## How it works

1. **You** export a recording file from your finished script.
2. **You** send the narrator the recording file and a copy of the video. Through
   [Google Drive](#sending-through-google-drive), the file is enough.
3. **The narrator** opens both in Scribecue and records each block.
4. **The narrator** exports the narration WAV and sends it to the mixer. With
   [alts](#alts), it's a zip.
5. **The mixer** imports it into their DAW. See [Mixing](MIXING.md).
6. **You** can open the WAV or zip in Scribecue to [check it](#checking-the-narration).
7. **For a fix,** you export a new version of the recording file, and the narrator records
   only the [pickups](#pickups). Through Google Drive, it reaches them by itself.

## Recording your own script

Writing and narrating it yourself? You don't need a recording file.

1. Open the project and its video.
2. Pick **Record** on the mode switch.
3. The first time, type the timecode of the video's first frame, and pick the
   [grace](#recording). Click **Record**.
4. Record each block, as in [Recording](#recording).
5. To change the script, pick **Write**. Pick **Record** again to carry on.

- **It's for writers who narrate their own scripts.** Send any other narrator a
  [recording file](#making-the-recording-file), not the project. A project lets them
  change the script.
- **The script is locked while you record.** Your project comes back when you switch mode.
- **Your takes stay with the project.** They're kept apart from any recording files you send.
- **Recorded some through the project's recording file?** In Record mode, choose
  **File → Import takes…**, then **Your recording file**. Lines you've reworded since need recording again.
- **Blocks you reword become [pickups](#pickups).** Your take of the old wording is labelled
  **original**.
- **To change the timecode or grace,** choose **File → Start timecode and grace…**.
- **Not in QC packages or shared projects.** Record doesn't show on the switch there.

To move to another computer with a project in Google Drive, keep your
[takes there too](#takes-in-google-drive). Otherwise take the project file, the video and your
takes:

- **Takes in a folder:** copy the folder too. Pick **Record**, then choose that folder.
- **Takes in the browser:** choose **Export → Session package** and take it too. Open it,
  then open the project and pick **Record**.
- **Save the project first.** The takes belong to it.

## Making the recording file

1. Open the script and its video in Write mode.
2. Choose **Export → Recording file**.
3. Check the timecode of the video's first frame. It's `00:00:00:00` unless you typed another before.
4. Pick the **Grace after each block**: how far a take may run past its block. See [slots](#recording).
5. Click **Save the file**.

Open the video first, so Scribecue can check the narrator has the same copy.

Any [no-go zones](GETTING-STARTED.md#no-go-zones) go in the file too. The narrator sees them,
and takes can't go in them.

Each file you save is the next version, so takes carry over. Made test files first? Click
**Start a new recording file** to save version 1, then type `START OVER` to confirm.

- Takes of the earlier versions don't carry over.
- It can't be undone.

[Extended blocks](WRITING.md#extended-ad) go in the file, and the narrator reads them with the
video stopped. See [Extended blocks](#extended-blocks).

### Sending through Google Drive

With Google Drive connected, under **Settings → Google Drive**, the narrator needs only the
recording file, once. The video and every later version reach them through your Drive.

1. In the recording file window, click **Send through Google Drive**.
2. For a large video, choose **Smaller (720p)** or **As it is** under **Video for the narrator**.
3. Click **Save the file**. Send the narrator the file it saves.

- **Smaller (720p)** is quicker to send and to download. Narrators don't need a sharp
  picture. Without ffmpeg in Docker, or with one too old to make it, run the command
  shown, then click **Choose the smaller copy…**.
- **It's encrypted** before it goes to your Drive. Anyone with the recording file can watch
  the video and get later versions.
- **Later versions:** export again as usual. Narrators get them within a few minutes, or
  the next time they open the recording. The file saved each time is a spare.
- **Changed the video?** Open the new one before exporting. It's sent instead, and
  narrators are offered it.
- **Stop sending** deletes the video and the recording file from your Drive. Narrators
  keep what they have, but get no more versions.
- **Start a new recording file** tells narrators to ask you for the new one.
- **It uses your Drive space,** about as much as the video sent.

## Recording

![Record mode: the script, the takes of block 3, and each block's picked take on the timeline under the video's waveform](../docs/screenshots/recording.png)

### Before you start

1. **Open the recording file and the video.** Drag both onto Scribecue together. It opens in
   Record mode, and reloading the page keeps you there.
2. **Choose where to keep the takes.** Scribecue asks the first time. See
   [Where takes are kept](#where-takes-are-kept).
3. **Follow the setup.** It helps you pick your microphone, set your [level](#levels) and choose
   a lead-in: how many seconds of video play before each block, from 1 to 5. It starts at 3. To
   change them later, use **Microphone, lead-in and sync**.

**Leave** closes the recording, and the script with it. Your takes are kept: open the recording
file again to carry on. Recording your own script, pick another mode instead.

**What to use**

- **Chrome, Edge, Firefox or Safari.**
- **Wired headphones.** Not Bluetooth.
- **A microphone or interface at 48 kHz,** if you can. Scribecue tells you if it's converting.

**Sound and picture**

- **To hear yourself,** plug your headphones into your audio interface, or into your USB
  microphone if it has a headphone socket. Scribecue doesn't play your voice back.
- **No socket?** Slide one side of the headphones off your ear.
- **The video's sound:** set it with **Video** under the video, from 0 dB (as it is) down to
  −30 dB. It starts at −30 dB. Double-click it to go back there.
- **The picture:** double-click it to float it, then drag it next to the script. It can go on
  another screen too. See [Floating the video](GETTING-STARTED.md#floating-the-video).
- **Return to start,** under **Settings → Editing**, puts the playhead back where you started
  playing when you stop. `RETURN` shows under the video while it's on.

![Record mode with the video floating beside the script, larger than its usual spot](../docs/screenshots/recording-floating.png)

### A file sent through Google Drive

- **Click Download the video** in the video area. It downloads once, into this browser.
  After that, it opens with the recording.
- **New versions arrive by themselves.** Opening the recording gets the latest.
- **While it's open,** a message and `NEW VERSION` under the video say one is ready. Click
  either to update. Takes carry over, and the pickups are listed.
- **Scribecue never updates during a take.**
- **Once the writer stops sending,** the video is removed from the browser after 14 days
  without opening the recording. Takes stay.
- **To free space sooner,** click **Delete…** next to **Downloaded videos** in
  **Settings → Storage** (**Offline and storage** on the web).

### Recording a block

1. Select the block. It opens in the list, locked.
2. Press Enter or R. Allow the microphone the first time.
3. The video plays from the lead-in, with the takes before it. Set your gain on the meter while it does.
   The block shows faded over the video, and the top right counts down to it, such as **Block 12 · 3**.
4. Read the line when the picture reaches it. The bar shows how much of the slot is left.
5. Press Enter, R or Space to stop. The take is saved straight away. Esc stops, discards it, and puts the playhead back.

The writer's notes for a block, such as how to say a name, show above its text, in the list and in the open block.

To turn off the faded block and the countdown, open Settings, then Appearance, and turn off **Heads-up**.

| Key | Does |
|---|---|
| `Enter` or `R` | Record the selected block, or stop |
| `Shift+Enter` or `Shift+R` | [Punch in](#punching-in) from the playhead |
| `E` / `Shift+E` | Playhead to the end of the next or previous part of the block's take |
| `X` | Split the block's take at the playhead |
| `S` | [Trim the silence](#editing-a-take) off the block's take and start it at the block |
| `Delete` | Delete the part of a take you last clicked |
| `Ctrl/Cmd+Z` | Bring back the take you deleted or discarded |
| `Esc` | Stop recording, and discard the take |
| `V` | Hear the block read by text to speech, as a guide |
| `P` | Go to the next [pickup](#pickups) |
| `A` | Switch to the block's [alt](#alts), or back |
| `Z` | [Zoom to the block's take](#editing-a-take), or back |
| `B` | [Sound cues](#sound-cues) on or off |
| `Alt+Shift+H` | [Check the words](#checking-the-words) in your takes |
| `Alt+Shift+M` | Open **Takes**, to check, clean up or move your takes, or keep them in Google Drive |
| `Alt+Shift+N` | [Import takes](#takes-from-another-daw) from another DAW, or another recording file |
| `Alt+Shift+T` | Change the start timecode and grace, for [your own script](#recording-your-own-script) |
| `Space` | Play or pause, or stop recording |
| `Alt+Shift+←` `Alt+Shift+→` | Previous or next block |

To change these keys, see [Changing shortcuts](SHORTCUTS.md#changing-shortcuts). They're under
**Record mode**.

### Slots and no-go zones

A block's **slot** is the time a take can use. It runs from the block's start to the end of its
**grace**: the extra time after the block.

- The writer picks the grace in the recording file, from none to 2 seconds. It's half a second
  unless they change it.
- A slot never runs into the next block, or into a no-go zone.
- A take that runs past it isn't cut off. It's marked in red until you
  [trim or move it](#editing-a-take).

**No-go zones** are hatched in red, such as ad breaks. Takes can't go there:

- A dragged take stops at a zone's edge.
- A take recorded into a zone is marked **runs into a no-go zone**. It stops the export until
  it's out of the zone.
- Read too slowly? Retake it, faster. Is the end only silence? Use **Fit in slot**, or move
  the take.

### Sound cues

Sound cues let you record without watching the screen. Press **B**, or click **CUES** under the
video, to turn them on. They stay on in this browser.

| You hear | Means |
|---|---|
| Three high pips | Counting in: start reading on the beat after the third |
| One middle tone | One second left in the slot |
| Two low tones | The slot has ended |

- Wear headphones, so the microphone doesn't pick the cues up.
- A short lead-in has room for fewer pips.
- A short slot has no one-second tone.
- Extended blocks get the count-in only.

With a screen reader, Scribecue says when recording starts and what was saved, such as how
far over the slot you went. It stays quiet while you read.

### Extended blocks

An extended block has no time limit. The video stops at its start, and you read at your own pace.

1. Press `Enter` or `R`, as for any block.
2. Read when the video stops.
3. Press `Enter` or `Space` when you've finished.

- When you play, the video stops for each extended take while it plays. Press `Space` to skip the rest.
- Punching in doesn't work on an extended block. Record it again instead.
- On the timeline, the take can run under the blocks after it. Those blocks aren't affected.

### Levels

Aim for each take's loudest moment to land in the pocket: −12 to −6 dBFS. Never go over −6.

| Peak | Means |
|---|---|
| −12 to −6 dBFS | In the pocket |
| −16 to −12 dBFS | Fine, for a quieter delivery |
| Below −16 dBFS | Very quiet: the export mentions it |
| Above −6 dBFS | Too loud: retake it, or the export won't go ahead |

**Mic check**, under the video, opens a tall meter with the pocket marked. Read a few
lines, including your loudest, and set your gain so the peaks land in it.

### Takes

- Every take is kept, under the video in Record mode.
- The take picked for each block shows on the timeline, under the video's waveform.
- The take you're recording grows there as you read, with its waveform.
- **While the video plays,** you hear the take picked for each block, where it was read.
  The lead-in plays them too, so you can match what came before.
  Click **TAKES** under the video to turn that off.
- **The selected block stays selected** as the video plays. **FOLLOW** only keeps the
  playhead in view.
- **Play** plays one take against the video.
- **Use** picks the take for the export. A new take is picked automatically.
- **Fine-tune** moves, trims or splits the take in the export by the millisecond.
- **Make alt** and **Make original** move a take between the block and its
  [alt](#alts).
- **Delete** removes a take. Press Ctrl/Cmd+Z, or click the message, to bring it back.
  Once you close the recording, it's gone.
- **Takes → Clean up takes…** deletes the takes you didn't use. See [Deleting takes](#deleting-takes).

### Takes from another DAW

Started recording in Reaper, Pro Tools or another DAW? Bring in what you have, and carry on
in Scribecue.

1. In the DAW, put each line where it belongs. Export one WAV **from the start of the
   programme**, with no processing.
2. Open the recording file, or your own project, in Record mode.
3. Choose **File → Import takes…**, then **A WAV from another DAW**.
4. Check what it found, then click **Import**.

- **Each line stays where the DAW had it.** Each becomes a take of the block it's at.
- **Skipped some blocks?** That's fine. They stay empty, for you to record.
- **Blocks with a take already** keep it in the export. The imported one is listed under it.
- **Things to look at** are listed first: lines that run over, are too loud, or are near no
  block. **Play** plays one.
- **Imported the wrong file?** Press Ctrl/Cmd+Z to take the takes out again.

If the lines don't match the blocks, change where **The file begins**:

| Choice | When to use it |
|---|---|
| **At its timestamp** | The DAW's timecode matches the recording file's. Only shown if the WAV has one. |
| **With the video** | The WAV starts at the video's first frame. |
| **Where it fits the blocks** | Scribecue found that every line is early or late by the same amount. |
| **At the playhead** | None of those. First put the playhead where the WAV begins. |

If it says the lines drift, the DAW is set to another frame rate. Fix that there, and export
again.

### Checking the words

Missed a sentence? Whisper can listen to your takes and list any with words missing. It runs
on your computer, and understands English.

1. Set up [Whisper](TRANSCRIBING.md#setting-it-up) once, if you haven't.
2. Choose **Takes → Check the words…**, under the video. It listens to the takes in the
   export.
3. For each take listed, **Play** it. Then **Go to** the block to record it again, or choose
   **It's fine**.

- Scribecue also offers this **after an import** and **before an export**.
- It only suggests. A take it lists can still be exported.
- It lists a whole sentence, or two or more words in a row, that it didn't hear. It also lists
  takes with no words, or that sound like another line.
- It doesn't list misheard names, or a single word left out.
- Each take is listened to once. Press **Stop** at any time, and carry on later.

### Punching in

Punch in to redo the end of a take, or to finish one you stopped early.

1. Put the playhead where you want to pick up. Press E to jump to the end of the take, or
   of each part in turn, or right-click the take and choose **Go to the end of the take**. Step back
   with the arrow keys if you need to.
2. Press Shift+Enter or Shift+R, or click **Punch in**.
3. The lead-in plays the takes before it, then this take up to the playhead. Read on from there.

The result is a new take: the old one up to the playhead, then the new reading. The old
take is kept, so **Use** brings it back.

### Editing a take

The picked takes show as clips on the timeline, in a track under the video's waveform.
Each block's slot is shaded green. Any part of a take past its slot is red.

To place a take precisely, press Z, or click **Take** at the top right of the timeline. The
block's slot and take fill the timeline. Press Z again to zoom back. Zoomed in, the take's
waveform and the video's are sharp enough to line up single sounds.

| To | Do |
|---|---|
| Move a take, or one part of it | Drag the clip |
| Trim it | Drag either end in |
| Split it | Put the playhead in it, then press X |
| Delete a part | Click it, then press Delete |
| Play it against the video | Double-click it |
| Cut the silence and start it at the block | Select its block, then press S |
| Trim silence, start at block, fit in slot or reset | Right-click it |

- Dragged edges snap to the block's start, the slot's end, the playhead and the other parts.
- Each part fades in and out over 5 ms as it plays and exports, so cutting into a word doesn't click. A split you haven't moved plays straight on.
- **Trim silence** cuts the quiet off both ends of every part. A click on its own goes too, such as the key you stopped with.
- **Start at block** moves the take so its sound starts where the block does.
- **Trim and start at block** does both, in that order. S does the same.
- **Fit in slot** trims the end to where the slot stops.
- **Reset** brings back the take as recorded, deleted parts too.
- **Fine-tune** in the list does the same by the millisecond, from the keyboard.

![Right-clicking a take that runs past its slot](../docs/screenshots/recording-menu.png)

To fix a late start, press S. To choose where the sound begins yourself, drag the take's
start in, then use **Start at block**.

To close up a pause, split the take in it, use **Trim silence**, then drag the second
part back. Parts can't overlap.

The recording itself isn't changed, so nothing is lost:

- To bring back sound you trimmed, split off or deleted, drag the end of the part beside it back out.
- It stops at the next part, or at the start or end of the recording.
- In **Fine-tune**, a trim below 0 does the same.

### Keeping takes in sync

With wired headphones, Scribecue keeps takes in sync by itself.

Bluetooth headphones delay what you hear, often by 150 to 300 ms. Scribecue warns when
your headphones look like Bluetooth. If you have to use them:

1. Open **Microphone, lead-in and sync** and click **Sync test**.
2. Raise or lower **Sync** until the flash and the beep happen together.

Play a take back to check it sits where you read it.

### Exporting the narration

Choose **Export → Narration WAV**. With [alts](#alts) recorded, it's **Narration
zip** instead.

- Any take above −6 dBFS, or running into a no-go zone, stops the export, alts included.
  Scribecue lists the blocks to fix or retake.
- Blocks with no take, takes that run long, and quiet takes don't stop it. Scribecue lists
  them: send that list with the WAV. A zip has it inside.

- With Whisper set up, Scribecue offers to [check the words](#checking-the-words) first.

![The notes to send with the WAV](../docs/screenshots/recording-export.png)

## Pickups

A pickup is a block the narrator records again, such as a misread name or a reworded
line. Takes carry over from one version of the recording file to the next, so only the
pickups need recording.

### Asking for pickups

![A block marked as a pickup, with a note for the narrator](../docs/screenshots/pickup-mark.png)

1. In Write mode, select a block and click **Pickup**. Add a note, such as how to say a
   name.
2. Reword any lines that need it. They're asked for anyway: Write mode says **Reworded: asked
   for anyway**, or **New** for an added line. Their button reads **Add a note** instead of
   **Pickup**.
3. Fixed only the script, such as a name spelt wrong but said right? Click **Script fix** on
   that block. It isn't asked for, and the narrator's take is kept. Reword it again and it's
   asked for again.
4. Choose **Export → Recording file** again. Scribecue says which version it is, and
   which blocks it asks for.

Export from the same script you sent before, so Scribecue knows what changed.

### Recording pickups

![Record mode on a reworded block: the pickup in the export, and the take of the old wording labelled original](../docs/screenshots/recording-pickups.png)

- Open the new recording file. Takes of unchanged lines are already in place, even if
  the line has moved.
- The count under the video says how many pickups are recorded.
- A pickup block shows its note, or the wording it replaces.
- Press P to go to the next pickup.
- A script fix shows the new wording, with your take still in place.
- Takes of a reworded line show as **Old take**. You can play them, but they can't go
  into the export.
- The take you had before the pickup is labelled **original**.
- **Compare** plays the original, then the pickup, each against the video.

Then choose **Export → Pickups WAV**. It holds only the new takes, as long as the
programme, so each one drops into place. Its markers carry the notes.

Started recording before Scribecue 0.68.0? Those takes stay with the old recording
file. To bring them in, open the new file, then choose **File → Import takes…** and
**An older recording file**.

## Alts

An alt is your own wording for a block, recorded beside the script's, such as "toward"
for "towards". The block and its takes stay as they are.

1. Select the block and press `A`, or click **Alt** in the open block.
2. Change the wording in the block's text box, then press `Enter`.
3. Press `Enter` or `R` to record it.
4. Press `A` to go back to the original.

- With Alt on, the video shows the alt's wording. Its takes are dashed on the timeline.
- The alt keeps the block's slot. The block doesn't get longer.
- A block has one alt, with takes of its own. **In export** picks one, as for the block.

Recorded a take on the wrong side? Click **Make original** beside an alt take, or **Make alt**
beside one of the block's. The take goes into the export there.

- If that side has takes already, Scribecue asks first. They're kept, but not in the export.
- **Make alt** needs the alt's wording. Write it first, as in step 2.
- Recorded the whole script as alts? Choose **Takes → Make every alt original…**.
  It moves every alt take at once, after asking.

With an alt recorded, **Export → Narration zip** saves:

| File | Holds |
| --- | --- |
| `…-narration.wav` | The narration, as without alts |
| `…-alts.wav` | Only the alts, as long as the programme |
| `…-notes.txt` | Each alt's wording, and the notes for the mixer |

## For the mixer

The narration is one Broadcast WAV, timestamped and marked at each block. Pickups and alts
come as WAVs of their own. [Mixing](MIXING.md) says how to bring them into a DAW.

## Checking the narration

The recording file is plain text, so a narrator could change it in a text editor. You
can't stop that, but Scribecue shows it.

1. Open your script.
2. Open the narration WAV or zip, as you'd open a video.

Scribecue lists any block whose text or timing differs from yours. It also says if the
recording file was changed by hand. Blocks you've changed since sending the file show up
too.

For a pickups WAV, it also says which pickups were recorded and which are still to do.
A button there clears the **Pickup** marks of the blocks that are done.

To check that every word was read, click **Check the words…**. Whisper listens to each block's
narration, and lists any with words missing, as when [checking takes](#checking-the-words). In
Write mode, **Pickup** asks for the block in the next recording file, with a note of what's
missing. In QC, **Comment** leaves a comment instead.

With alts, it lists each one. In Write mode, **Use** makes an alt the block's text. The
block keeps its timing, since the alt was read in its slot.

![A pickups WAV that matches the script](../docs/screenshots/check-pickups.png)

![A pickups WAV checked after block 5 was changed](../docs/screenshots/check-mismatch.png)

### An extended video for the narration

With extended blocks, a narrator's reads rarely take as long as the text to speech did. A
video made in Write mode would stop for the wrong lengths. Make one from the narration
instead:

1. Open the script and the programme's video.
2. Open the full narration WAV or zip. The check opens.
3. Click **Export extended video**.

The picture stops for each of the narrator's pauses, so the narration lines up with it.

| Option | Does |
|---|---|
| **Include the narration** | On: the narration is mixed in. Off: the programme's sound alone, to mix in an editor. |
| **Export pause list** | Saves a CSV of where the video stops and for how long, for other editors. |

- It needs ffmpeg, as Write mode's extended video does. Without it, you get the audio and a command to [run yourself](GETTING-STARTED.md#running-ffmpeg-yourself).
- A progress bar shows under the header. **Stop** there cancels it.
- WAVs exported before Scribecue 0.87 don't keep their pauses. Export the narration again from Record mode.
- Pickups and alts WAVs don't offer it. Use the full narration.

## Where takes are kept

The first time you open a recording, Scribecue asks where to keep its takes. A minute of
takes uses about 8.6 MB.

| Choice | What happens |
|---|---|
| **Choose folder…** | Each take is saved there as you record it. Chrome and Edge only. |
| **Keep in this browser** | Only this browser has them. Clearing its data for Scribecue deletes them. |

- **Pick an empty folder,** or one of your own: Scribecue makes a folder for the takes
  inside it.
- **After a reload,** the browser asks again before Scribecue may use the folder. Click
  **Resume in** and the folder's name, under the video.
- **Chose the browser?** Choose **Takes → Move takes to a folder…**. New takes are saved there too.
- **New versions** of the recording file use the same folder.
- **Takes from earlier versions** of Scribecue, kept in the browser, move into the folder
  you choose.

### Takes in Google Drive

For [your own script](#recording-your-own-script), in a project saved to Google Drive. Your
takes come with the project to any computer you connect.

1. Pick **Record**, then click the message that offers it. Or choose **Takes → Takes in Google
   Drive…**, under the video.
2. Click **Keep takes in Google Drive**.

New takes then go there by themselves. So do your choices, trims and deletions. Wait for
**Takes in Drive**, under the video, before you close Scribecue.

On the other computer:

1. Open the project from Google Drive. If its
   [video is there too](GETTING-STARTED.md#the-video-in-google-drive), click **Download the
   video**.
2. Pick **Record**, and choose where to keep the takes.
3. Click **Download takes**. Later ones come by themselves.

- **Recording never waits for Drive.** Each take is saved on this computer first.
- **Offline?** Carry on. They go when you're back online.
- **Left some behind?** Takes not sent when you closed Scribecue go the next time you pick
  **Record** there.
- **Record on one computer at a time.** If you do use two, every take is kept.
- **Only you can get them.** They're in the **Scribecue** folder in your Drive, as ordinary WAV
  files. Unlike the video, they aren't encrypted.
- **They use your Drive space,** about 8.6 MB a minute.
- **A take you delete** goes to Drive's bin when you leave Record mode.
- **To stop,** click **Delete from Drive…** in the same window. The takes on your computers stay.
  On a new computer, download them first: the button shows once it has them all.

### Moving to another computer

Recording your own script, with the project in Google Drive? Use
[Takes in Google Drive](#takes-in-google-drive) instead.

**Takes in a folder:** copy the recording file, the video and the takes folder. Open the
recording file on the other computer, and choose the copied folder. Video sent through
Google Drive? Click **Download the video** there instead of copying it.

**Takes in the browser:** use a session package.

1. Choose **Export → Session package**. It's one file with the script and the takes.
2. Choose **Every take**, or **Chosen takes only** for a smaller file. That keeps the takes
   in the export, and the take each pickup replaced.
3. Open it in Scribecue on the other computer.
4. Choose a folder for the takes. Recording your own script? Open the project too, and pick
   **Record**.
5. Sent the video through Google Drive? Click **Download the video**. Otherwise, open your
   copy.

### Deleting takes

**Takes you didn't use:** choose **Takes → Clean up takes…**, under the video.

- It lists every take that isn't in the export, with its length and size.
- Takes of lines that have changed since are listed too.
- Each one is chosen, except the take a pickup replaced, since **Compare** plays it.
- Click **Play** to hear one. Click **Choose** again to keep it.
- Press Ctrl/Cmd+Z to bring them back. Once you close the recording, they're gone.

**A whole recording:**

- **In a folder,** the takes are your own files. Delete the folder when you're done.
- **In the browser,** click **Delete…** next to **Recorded takes** in **Settings → Storage**
  (**Offline and storage** on the web). Choose the recordings to delete, by video name. The others stay.

Export any narration you still need first.
