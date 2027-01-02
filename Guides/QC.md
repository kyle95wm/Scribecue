# QC review

Review an audio description script or a finished programme, leave comments, and return
one project with your findings. You don't need an AI provider or a paid voice to comment.

## Contents

- [Prepare the handoff](#prepare-the-handoff)
- [Open a review copy](#open-a-review-copy)
  - [What you can change](#what-you-can-change)
  - [Starting different work](#starting-different-work)
- [Choose what you hear](#choose-what-you-hear)
  - [Make a portable QC package](#make-a-portable-qc-package)
  - [New readings](#new-readings)
  - [Checking a narration WAV](#checking-a-narration-wav)
- [Work through the programme](#work-through-the-programme)
- [Add useful comments](#add-useful-comments)
  - [On a block](#on-a-block)
  - [At a time on the timeline](#at-a-time-on-the-timeline)
  - [Make the next action clear](#make-the-next-action-clear)
  - [How comments behave](#how-comments-behave)
  - [Make corrections in QC](#make-corrections-in-qc)
- [Check fixes and resolve comments](#check-fixes-and-resolve-comments)
- [Check spelling and grammar first](#check-spelling-and-grammar-first)
- [Save and return the review](#save-and-return-the-review)
- [Notes in a spreadsheet](#notes-in-a-spreadsheet)
  - [Switching to the original sound](#switching-to-the-original-sound)
- [When the spreadsheet comes back](#when-the-spreadsheet-comes-back)
- [Compare a returned review](#compare-a-returned-review)
  - [After you accept](#after-you-accept)
  - [Combining two packages](#combining-two-packages)
  - [If it can't be compared](#if-it-cant-be-compared)
- [QC keys](#qc-keys)
- [Common problems](#common-problems)

## Prepare the handoff

Ask the person sending the review for:

- **The script.** For a text to speech review, a QC package: a zip with the script, the
  writer's readings and usually the video. For a recorded mix, a `.scribecue` project.
- **The matching video or audio,** if it isn't in the package. A project doesn't contain it.
  Check the cut, lead-in and duration match the writer's copy.
- **The review brief.** Agree whether you should comment only or make fixes. Confirm the
  audience, house style, deadline and who signs off the result.
- **A review mix, for recorded audio QC.** Ask for a video with the narration and programme
  sound together. A text-to-speech preview won't tell you how the recorded narrator sounds.

Use a current version of Scribecue on both computers so both can read and save comments.

For several reviewers, name each copy and agree who combines the findings. New QC
packages keep a starting point for comparing returned reviews. To review live instead, see
[Sharing a project](SHARING.md).

## Open a review copy

1. Open Scribecue in Chrome or Edge. On a first visit, choose **QC review** in setup. Add your
   name there if you want it on your comments.
2. Drag the QC package's zip onto Scribecue. You don't need to unzip it. For a project, drag it
   and its video on together. Or press `Ctrl/Cmd+O` for the
   project, then `Ctrl/Cmd+Shift+O` for its media. **Reopen** works too.
3. Save a separate copy with `Ctrl/Cmd+Shift+S` before making changes. For example,
   `episode-03-qc-sam-round1.scribecueqc`. Keep the same ending.
4. Check a familiar scene near the beginning and another later on. Make sure the blocks
   line up with the same picture and sound throughout.

### What you can change

The header says **Comments only** or **Edits allowed**. Whoever made the package decides, and
it stays that way when you save. Need to make corrections? Ask for a new package.

| You opened | You can |
| --- | --- |
| A comments-only package | Leave comments. The script and timings are fixed. |
| An editable package | Also correct text, timings, pronunciation, voices and speeds. |
| A plain project | Leave comments. To edit it, use Write or Transcribe. |
| Your own project, after accepting a review | Edit it in QC too. The header says **Authoring project**. |

- When you change a block's words or speed, its end moves to where its reading finishes, up to
  the start of the next block. Setting the end by hand stops this until the next change.
- Older packages with no saved permission open as comments-only. New ones need an updated
  Scribecue on both computers.

### Starting different work

Click **File**, then **Close** (`Alt+Shift+W`). With unsaved changes, choose **Save and close**
or **Close without saving**. To return to the review, open your saved package again.

A recording file (`.scribecuerec`) opens in Record mode. Click **Leave**, then open the
project or QC package. [Recording narration](RECORDING.md) covers recording files.

## Choose what you hear

Click **QC** under the video to choose the source and check the project’s voices.

| Source | Use it for |
| --- | --- |
| **Programme sound** | A recorded description mix. Choose its track in Audio. No TTS is added. |
| **Original readings** | The default for packages. Google, Amazon Polly and Kokoro blocks play the writer’s audio, with no key or Docker needed. Your computer reads Piper blocks. |
| **Approximate TTS preview** | A project without packaged audio. Available project voices are used; missing voices use the preview voice you choose. |

![QC playback choices and voice availability](../docs/screenshots/qc-playback.png)

In a [shared project](SHARING.md), there's no choice to make. Blocks are read with the
project's voices, as in Write. To hear the programme alone, move the mix slider under the
video all the way to **Video**.

**If a project's voices are missing,** it opens in QC with the voice check showing. It keeps the
saved timings, and only uses another voice if you choose to.

**Checking the timing?** Use original readings or a recorded review mix. Another voice can take
a different time to say the same words, so an approximate preview only helps check wording.
It can't stand in for a narrator's delivery either.

In a project with [Extended AD](WRITING.md#extended-ad), the video pauses while those
blocks are read. Programme sound doesn't pause.

The **Video / TTS** slider balances readings against the programme. Avoid playing TTS
over a track that already contains description. `T` and `Shift+T` change audio tracks.

### Make a portable QC package

1. In Write mode, check the script, voice choices, speeds and timings.
2. Choose **Export → QC package**, then **Someone with Scribecue**. The voice check includes
   each block’s own voice.
3. Choose **Allow reviewers to edit blocks** if corrections are part of the brief.
   Leave it off for comments-only review. This choice is saved in the package.
4. Leave **Include the video** on, unless they have it already. It goes in as it is, so the zip
   is about as big as the video.
5. Click **Make QC package** and choose where to save it. Progress is shown; **Stop** cancels.
6. Save your working project too, so it keeps the review’s starting point.
7. Send the zip with your review brief.

The zip holds the `.scribecueqc` package, the video and **How to review.txt**.

**Video in your Google Drive?** The package doesn't give access to it. Packages made in 0.161.4
or earlier hold its key, so take care who has them if you send that video through **Share**.

![QC package export with its voice check](../docs/screenshots/qc-package.png)

What happens to each voice:

| Voice | In the package |
| --- | --- |
| **Google Cloud** | Its audio. The reviewer needs no key. |
| **Amazon Polly** | Its audio. The reviewer needs no key. |
| **Kokoro** | Its audio. The reviewer doesn't need Docker. |
| **Piper** | No audio, so the file stays small. The reviewer's computer reads these blocks. |
| Built-in and online browser voices | Can't be used. Choose another voice, or supply a recorded review mix. |

- **Missing a Piper voice?** Scribecue offers to download it when the package opens. To get it
  later, click **QC** under the video. Without it, those blocks say **Needs** and the voice's
  name.
- **Cost:** making the readings sends text to Google or Amazon, and can use your quota or cost
  money.
- **Your keys stay private,** unless you choose to include a separate review key.
- **Moving or resizing a block** reuses its audio, unless you change the speed. The open block
  warns when a reading runs past its end.

### New readings

In an editable package with Google or Amazon Polly voices, a changed block is read when you
finish editing it, as in Write mode. This covers new wording, a new speed, and blocks you add.

- **The voice** is the block's original one. Added blocks use the package's.
- **Changed the words back?** The block uses the original reading again, with its length.
- **Readings are saved,** so they replay offline and after reopening.
- **It needs the internet,** and sends the changed text to Google or Amazon. Playing, moving or
  deleting a block sends nothing.

Press `V` to hear a block. **Hear previous reading** plays the original alone.

![A new reading beside the original reading](../docs/screenshots/qc-google-rewrite.png)

**Whose key is used:** yours first. If it fails, Scribecue asks before using the writer's key in
the package. With no key of your own, it uses the package's. Without either, the block says
**Needs a Google key** or **Needs an AWS key**.

**To send a key with a package:**

1. Make a new key just for this review. See [Google keys](GOOGLE-VOICES.md#keys-for-qc-reviews)
   and [AWS keys](POLLY-VOICES.md#keys-for-qc-reviews).
2. When exporting, turn on **Allow reviewers to edit blocks**, then **Include a separate Google
   review key** or **Include a separate Amazon Polly review key**. Paste the key.
3. Delete the key when the review is done. Anyone with the package can read it.

| Changed block | To hear it |
| --- | --- |
| Google or Amazon Polly | Read again with a key, as above |
| Piper | Read again by your computer |
| Kokoro | Ask for a fresh package, or choose an approximate preview |
| Changed to another voice | Ask for a fresh package. It says **New voice · needs a fresh package** |

Press **Save** as you work, then send the saved package back to the writer. It keeps your
comments, fixes and new readings.

### Checking a narration WAV

1. Open the script, then open the narration WAV or zip exported by Scribecue.
2. Read the list. Scribecue compares the script and timings in the recording with the project
   you have open. It also says if the file was changed outside Scribecue.
3. To check that all the words were read, click **Check the words…**. Whisper lists blocks with
   words missing, or with no narration.
4. **Play** each one, then choose **Comment** to leave a note on its block.

- **Checking the words** needs [speech to text](TRANSCRIBING.md#setting-it-up) set up, and
  understands English.
- **Neither checks pronunciation or sound quality.** To listen against the video and comment, ask
  for a review video with the narration mixed in.
- **With extended blocks,** the same window can make
  [an extended video](RECORDING.md#an-extended-video-for-the-narration) that stops for the
  narrator's own pauses.

See [Checking the narration](RECORDING.md#checking-the-narration).

## Work through the programme

Play a scene before judging individual blocks, then return to anything that needs a
closer listen.

| Check | Questions to ask |
| --- | --- |
| Meaning | Does the description match what's visible? Is an action, character or change of place missing or misleading? |
| Clarity | Can a listener follow who is doing what? Are names, terms and pronouns consistent? |
| Information | Does it add useful visual information? Does it repeat something already clear from the sound, or reveal something before the programme does? |
| Timing | Does it fit around dialogue, lyrics and sounds the audience needs? Does the description arrive at the right point in the action? |
| Pacing | Is there enough room to understand the words? Does the scene need more breathing space? |
| Delivery and mix | In recorded audio, are names said correctly? Are words missing, repeated or cut off? Is the narration clear against the programme, without distracting level changes or noise? |

Use the agreed brief to judge wording, detail and style. Separate an error from a
preference so the writer knows which changes matter.

- **Replay a block:** select it and press `Shift+Space`. For context, set a **Lead-in** in
  Settings, under Editing, to start a few seconds before it. Listen past its end as well.
- **Loop:** press `L` to repeat a block. Turn looping off before continuing through the programme.
- **Find a point:** click the time ruler, step with `←` or `→`, or press `Alt+Shift+J`
  to type a time. `/` searches block text; type `#12` to find block 12.
- **Keep up:** `F` turns Follow on or off. When it's on, the selected block changes as
  playback reaches each one. Pause before composing a block comment and check its target.

- **While typing a comment,** `Space` types a space. To use the playback keys, close the drawer
  with `Esc`.

Finish with a pass at normal speed, even if you slowed down difficult sections.

## Add useful comments

### On a block

1. Pause and click the block to open it.
2. Click **Comment** beneath its text. The drawer names the block and its start time.
3. Check **Your name**. It fills in if you saved one. Leave it blank to post without a name.
4. Write the comment and click **Post comment**. Repeat for separate issues.

To save your name, or forget it, open **Settings**, under **General**. It stays in this
browser. A name typed only in the drawer isn't saved.

Each comment keeps the name it was posted with. A blank name displays as **Reviewer**.
Names are labels, not verified accounts.

### At a time on the timeline

Right-click the point you want to comment on. Or put the playhead there, then open
the **Comments** icon at the right edge (`Alt+Shift+C`). The **Time** field can be changed before posting.
It accepts a timecode such as `00:00:23:12`, or seconds.

Use a timeline comment for a missing block, a sound or picture problem, or an observation
about a whole scene. The comment marks one point. If it concerns a range, write the start
and end in the text.

![Comments on a block and a timeline time beside the script](../docs/screenshots/comments.png)

### Make the next action clear

Say what's wrong, why it matters and what should be checked or changed. Put one issue in
each comment so it can be resolved on its own. For example:

- **Timing:** “The last two words cover the next speaker. Could this end before the reply?”
- **Wording:** “She passes the key to Mara, rather than taking it. Please check the action.”
- **Retake:** “The narrator says ‘Marla’ here. The character is Mara.”
- **Scene note:** “From 00:04:12:00 to 00:04:20:00, check whether the footsteps already make the movement clear.”

If you propose replacement wording, say it's a suggestion. To answer a note, add another
comment on the same block or time and identify the issue you're answering.

### How comments behave

- Click a comment's **block or time** to jump there. Comments are ordered by their position
  in the programme. Use **Previous** and **Next** for further pages.
- A block comment follows the block when its timing changes. A timeline comment keeps its
  fixed time. Neither follows a new picture edit automatically.
- Splitting leaves comments on the first half. Merging keeps both blocks' comments.
  Deleting a block deletes its comments too, so check them before removing it.
- **Edit** changes the text; click **Save** when done. **Delete** removes the comment.
  Anyone with the project can edit or delete its comments, including another reviewer's.
- To undo a posted comment change, close the drawer with `Esc`, then press `Ctrl/Cmd+Z`.
  Inside a text box, that shortcut undoes typing instead.

### Make corrections in QC

1. Check that the header says **Edits allowed** or **Authoring project**. Otherwise, return comments or ask the
   writer for a package that permits corrections.
2. Click a block and make the agreed correction. Change its times directly or drag it.
3. Check the reading status. A new voice or corrected text needs fresh audio before
   original playback can confirm its pacing.
4. Close the editor and use `Ctrl/Cmd+Z` to undo a block change if needed.
5. Save the review and tell the writer what you changed. The package keeps its permission.

Comments-only packages stay in QC and cannot be repackaged with different permissions
through Scribecue. Keep the writer’s project for authoring and creating a new handoff.

![A package that allows block edits, with the Comments drawer open](../docs/screenshots/qc-editing.png)

## Check fixes and resolve comments

1. Open the revised project with the matching media.
2. Click each comment's block or time and check the change in context.
3. Click **Resolve** only when the issue is dealt with. It stays in the project but is
   hidden from the normal list.
4. Turn on **Show resolved** to see open and resolved comments together. Use **Reopen**
   if the issue remains or a later change brings it back.

Don't delete a note just because you've read it. Resolve keeps its text, reviewer name
and original posting time available for the next person. It isn't a formal sign-off.
Agree who resolves issues and who approves the finished programme.

## Check spelling and grammar first

Misspelled words are underlined in the list. For grammar too, press `Alt+Shift+K` when a script arrives. If the list is long, you can send it back before
you spend time on it. See [Checking spelling and grammar](GETTING-STARTED.md#checking-spelling-and-grammar).

## Save and return the review

1. Press `Ctrl/Cmd+S`. Check the project no longer has an unsaved-changes dot beside its name.
   If it says **autosave paused**, click it to allow saving, or save a new copy.
2. Send the file you saved: the `.scribecueqc` package or the `.scribecue` project.
   Include changed media only if you've agreed to supply it.
   With a QC package open in QC, there's no Export. SRT and WebVTT can't carry comments.
3. Say which source project and picture cut you reviewed. State whether you changed
   the script or timings, and whether any checks remain unfinished.

- **In other browsers than Chrome and Edge,** each save downloads a copy. Return the newest one.
  See [Saving](GETTING-STARTED.md#saving).
- **Several reviewers?** Keep each returned package until you've
  [combined the findings](#compare-a-returned-review). Opening a file replaces the current review.
- **What others can read:** anyone you send a project to can read its resolved comments and notes
  too. See [Privacy](../README.md#privacy) for what online voices and AI help send.

## Notes in a spreadsheet

For a reviewer who doesn't use Scribecue, or for notes to the narrator and mixer as well as
the writer.

**To make it:**

1. In Write or QC mode, choose **Export → QC package**, then **Someone without Scribecue**.
2. To make a video for them too, turn on **Include a video**. The time is always on the picture,
   to match the spreadsheet. Choose the rest:

   | Choice | What it does |
   | --- | --- |
   | **The readings** | Mixes the voices in, as in the [full mix](WRITING.md#exporting-the-full-mix). The reviewer can still [switch to the original sound](#switching-to-the-original-sound). Turn it off if the video already has the narration. |
   | **Resolution** | Smaller is quicker to make and send. |

3. Click **Make QC package** and choose where to save it. You can close the window while it works.
4. Send the zip. It holds the spreadsheet, the video and **How to review.txt**. Without a video,
   send your own video or finished mix too.

![A spreadsheet and a video for a reviewer without Scribecue](../docs/screenshots/qc-notes.png)

- **Making the video takes a while.** A two-hour film can take 10 to 20 minutes, or longer on an
  older computer. Keep the tab open until it's done.
- **Chrome and Edge make it by themselves.** With
  [ffmpeg in Docker](INSTALL.md#the-full-mix-in-the-video-ffmpeg), ffmpeg makes it instead.
- **In other browsers without ffmpeg,** you get the files it needs and a command to
  [run yourself](GETTING-STARTED.md#running-ffmpeg-yourself).
- **Built-in and online browser voices** can't go in a video. It has the programme's own sound
  instead.
- **With [Extended AD](WRITING.md#extended-ad),** the video stops for those blocks, and the
  spreadsheet's times follow it.

**To fill it in,** the reviewer takes the files out of the zip, then:

1. Find the block the note is about. Each has a row, with its times and words. **Script notes**
   has any notes the writer put on the block.
2. Click the cell under **Who it’s for**, then its arrow. Pick who should act on the note, such as
   **Writer** or **Narrator + mixer**. It's orange while there's a note with nobody picked.
3. Write the note under **QC note**.
4. If the block should change, pick how under **Change**. Leave it empty for an ordinary note.

   | Change | What to do |
   | --- | --- |
   | **Reword** | Write the new words under **QC note**. Leave the description as it is. |
   | **Remove** | Nothing more. A reason under **QC note** helps. Don't delete the row. |
   | **Add** | Use an empty row at the end. Type its time under **Start**, as in `00:12:30:00`, and its words under **Description** or **QC note**. |

   It's orange while the new words are missing.
5. For any other note that isn't about a block, use an empty row at the end too, with its time.

**To see one person's notes:** click the arrow beside **Who it’s for**, type their role, such as
`narrator`, in the search box, then click **OK**. That includes notes they share with others.

6. Save it as an Excel file (`.xlsx`) and send it back.

### Switching to the original sound

A video with the readings has two sound tracks: **With description**, which plays first, and
**Original sound**. Switch to hear whether a block covers dialogue, or to watch without the
readings.

| Player | To switch |
| --- | --- |
| VLC | **Audio → Audio Track** |
| QuickTime Player | **View → Languages**, then the second one. It doesn't show their names. |

- **Not every player can switch.** Browsers and online previews often play only the first.
  [VLC](https://www.videolan.org) is free.
- **How to review.txt** tells the reviewer this too.
- **With Extended AD,** the original sound goes quiet while the video stops, so both tracks
  keep time.

## When the spreadsheet comes back

1. Open the project it was made from, in Write or QC.
2. Drop the spreadsheet on the window, zipped or not, or choose it with **File → Open…**. In QC, **Compare
   returned review** takes it too.
3. Read what's in it, then click **Bring them in**.
4. Accept or reject each change in **Pending review**, then click **Apply choices**. Undo takes
   them all back.

| In the spreadsheet | In your project |
| --- | --- |
| A note on a block | A comment on that block, with who it's for |
| A note with only a time | A comment at that time |
| **Reword**, **Remove** or **Add** | A change to accept or reject |
| New words typed over the description, or new times | A change to accept or reject |
| Anything typed over **Script notes** | A comment on that block. The block’s own notes stay as they are |

- **Anything unclear is listed,** such as a new block with no time. It's kept as a comment, so
  nothing is lost.
- **A deleted row doesn't remove its block.** The window says which rows are missing.
- **Both changed** marks blocks you've edited since you sent the spreadsheet.
- **A new block that overlaps another** says so. Change its times before you accept it.
- **Sorting and filtering are fine.** So are rows added in the middle. The hidden **Block ID**
  column has to stay.
- **Opening it twice** doesn't add the same comments again.

## Compare a returned review

For a QC package. For a spreadsheet, see
[When the spreadsheet comes back](#when-the-spreadsheet-comes-back).

1. Open your saved authoring `.scribecue` project, then switch to **QC**.
2. Click **QC** under the video, then **Compare returned review**.
3. Choose the returned `.scribecueqc` package, or a zip with it in.
4. If the reviewer changed any blocks, **Pending review** opens above the script.
   Click a change to see your version and theirs. The timeline outlines where theirs would go.
5. Click ✓ to accept a change, or ✗ to keep yours. The next change opens by itself.
   To adjust a change before accepting it, edit the returned wording, start or end.
   This accepts it with your edits. **Use as returned** undoes them.
6. To decide the remaining ones at once, use **Accept the rest** or **Reject the rest**.
7. Click **Accept review** (**Save combined review** for a QC package). Your choices and the
   reviewer's comments are applied together.

- **Each change says who returned it,** if they saved a name.
- **Both changed** marks blocks you also edited. Comments need a choice only if you both changed
  the same one.
- **A split or merge** shows as more than one change. Accept or reject them together.
- **Switch to Blocks** to check the script meanwhile.
- **Close** stops without changing anything. Your choices aren't kept after that, or if you
  reload the page.

![Pending review with a moved block outlined on the timeline](../docs/screenshots/qc-compare.png)

### After you accept

The comments and corrections are in your authoring project. The header says **Authoring
project**: make fixes in QC with the comments open, or switch to Write.

![Accepting returned feedback into the authoring project](../docs/screenshots/qc-accept.png)

- **Keep the returned package.** Your project doesn't contain its readings.
- **Reopening the project elsewhere?** Click **QC → Locate original readings** and choose that
  package. Your script and comments stay as they are.
- **Changed wording** keeps its previous reading until you make fresh audio.

![An editable authoring project with the reviewer’s comments](../docs/screenshots/qc-authoring.png)

### Combining two packages

Open the original package instead of your project, then compare the other with it. The final
button is **Save combined review**. The result is still a QC package, with the same permission.

### If it can't be compared

- **Both files need the same saved starting point.** If it's an older package, or yours no longer
  has it, export a new QC package.
- **Changed permission or original audio** is refused.
- **Comments-only packages** can bring back comments, but not changes to the script or timings.
- **Cancelled, or a save failed?** Your current work is unchanged.

## QC keys

These work outside a text field. For every key, and how to change them, see
[Keyboard shortcuts](SHORTCUTS.md).

| Key | Action |
| --- | --- |
| `Ctrl/Cmd+O` | Open a project or script |
| `Ctrl/Cmd+Shift+O` | Open video or audio |
| `Ctrl/Cmd+Shift+S` | Save a separate project copy |
| `Ctrl/Cmd+S` | Save the review |
| `Space` | Play or pause |
| `Shift+Space` | Play the selected block once |
| `L` | Loop a block |
| `V` | Hear the selected block with the chosen QC source |
| `↑` / `↓` | Select the previous / next block |
| `↑` / `↓` in Pending review | Select the previous / next change |
| `←` / `→` | Move one frame back / forward |
| `Shift+←` / `Shift+→` | Move three seconds back / forward |
| `Alt+Shift+J` | Jump to a time |
| `/` | Search block text or a block number |
| `T` / `Shift+T` | Next / previous audio track |
| `Alt+Shift+C` | Open or close Comments |
| `Esc` | Close the Comments drawer |
| `\` | Reset playback speed to 1× |
| `?` | Show all shortcuts |

## Common problems

| Problem | What to do |
| --- | --- |
| No Comment button | Select QC, then open a block. Comments are hidden in all other modes. |
| The note is on the wrong target | Check the target above the comment box. Use the block's Comment button for a block, or right-click the timeline for a time. Delete and repost a misplaced note. |
| Two voices speak at once | Choose Programme sound for a recorded description mix, or choose the original soundtrack when playing packaged readings. |
| No narration | Check Audio, volume and the QC playback source. Changed Google and Amazon Polly blocks need a key and internet. Other missing recordings need a fresh package from the writer. |
| “No open comments” | Try Show resolved. Also check you're opening the returned project, rather than the original file or an SRT export. |
| All notes don't fit in the drawer | Scroll its comment list and use Previous / Next for further pages. |
| Timing differs between copies | Confirm the picture cut and lead-in. Use original readings; substitute voices can have different lengths. |
| Narration “matches”, but sounds wrong | The WAV comparison checks the saved script and timings. Listen to the actual recording to check delivery and the mix. |

If you are also making fixes, [Writing](WRITING.md) covers reading speeds and timings;
[Transcribing](TRANSCRIBING.md#checking-and-fixing) covers checking recorded description.
