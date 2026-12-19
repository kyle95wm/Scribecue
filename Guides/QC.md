# QC review

Review an audio description script or a finished programme, leave comments, and return
one project with your findings. You don't need an AI provider or a paid voice to comment.

## Contents

- [Prepare the handoff](#prepare-the-handoff)
- [Open a review copy](#open-a-review-copy)
- [Choose what you hear](#choose-what-you-hear)
- [Work through the programme](#work-through-the-programme)
- [Add useful comments](#add-useful-comments)
- [Check fixes and resolve comments](#check-fixes-and-resolve-comments)
- [Save and return the review](#save-and-return-the-review)
- [Compare a returned review](#compare-a-returned-review)
- [QC keys](#qc-keys)
- [Common problems](#common-problems)

## Prepare the handoff

Ask the person sending the review for:

- **A `.scribecueqc` package for a TTS review, or a `.scribecue` project for a recorded mix.** Both keep the script, timings and comments. The package also keeps the writer’s Google and Kokoro readings.
- **The matching video or audio.** The project refers to it; it doesn't contain the media.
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

1. Use Chrome or Edge on a computer. Open Scribecue. On a first visit, choose **QC review** in setup. Add your name there if you want it on your comments.
2. Drag the project and its video onto Scribecue together. Or press `Ctrl/Cmd+O` for the
   project, then `Ctrl/Cmd+Shift+O` for its media. **Reopen** works too, if it offers the right video.
3. Save a separate copy with `Ctrl/Cmd+Shift+S` before making changes. For example,
   `episode-03-qc-sam-round1.scribecueqc` (keep the original extension). If your browser downloads a copy, rename that file.
4. Check a familiar scene near the beginning and another later on. Make sure the blocks
   line up with the same picture and sound throughout.

Select **QC** at the top. The package creator decides
whether you can edit blocks. The header says **Comments only** or **Edits allowed**.
There is no permission switch for the reviewer.

A comments-only package keeps its script and timings fixed. An editable package lets you
correct text, timings, pronunciation, block voices and speeds while keeping Comments open.
Saving or reloading keeps the creator’s choice. Ask for a new package if you need
permission to make corrections.

When you change a block’s words or speed, its end moves to where its reading finishes,
up to the start of the next block. Setting the end by hand stops this until the next change.

Plain projects start read-only in QC; use Write or Transcribe to edit them. After you
accept a review into your authoring project, you can edit it in QC too. The header says
**Authoring project**. The reviewer’s permission does not restrict your project.
Older QC packages without a saved permission open as comments-only. New packages need
an updated Scribecue on both computers so the creator’s choice is respected.

To leave a review and start different work, click **File**, then **Close** (`Alt+Shift+W`).
If you have unsaved changes, choose **Save and close** or **Close without saving**.
A blank project opens in Write mode. Reopen your saved package to return to the review.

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

A plain project defaults to programme sound in QC. If a project’s voices are missing,
Scribecue opens it in QC and shows the voice check. It keeps the saved timings instead
of fitting them to a substitute voice. Nothing switches to an approximate preview
without your choice.

Different voices can take different times to say the same words. An approximate
preview helps check wording, but cannot establish the writer’s pacing. Listen to the
whole gap, including the dialogue after it. For a timing decision, ask for original
readings or a recorded review mix. Synthetic speech cannot approve a narrator’s delivery.

In a project with [Extended AD](WRITING.md#extended-ad), the video pauses while those
blocks are read. Programme sound doesn't pause.

The **Video / TTS** slider balances readings against the programme. Avoid playing TTS
over a track that already contains description. `T` and `Shift+T` change audio tracks.

### Make a portable QC package

1. In Write mode, check the script, voice choices, speeds and timings.
2. Choose **Export → QC package**. The voice check includes each block’s own voice.
3. Choose **Allow reviewers to edit blocks** if corrections are part of the brief.
   Leave it off for comments-only review. This choice is saved in the package.
4. Click **Make QC package** and wait for the readings. Progress is shown; **Stop** cancels.
5. Save your working project too, so it keeps the review’s starting point.
6. Send the `.scribecueqc` file with the matching video and review brief.

![QC package export with its voice check](../docs/screenshots/qc-package.png)

What happens to each voice:

| Voice | In the package |
| --- | --- |
| **Google Cloud** | Its audio. The reviewer needs no key. |
| **Amazon Polly** | Its audio. The reviewer needs no key. |
| **Kokoro** | Its audio. The reviewer doesn't need Docker. |
| **Piper** | No audio, so the file stays small. The reviewer's computer reads these blocks. |
| Built-in and online browser voices | Can't be used. Choose another voice, or supply a recorded review mix. |

If a reviewer doesn't have a package's Piper voice, Scribecue offers to download it when
the package opens. Click **QC** under the video to get it later. Without it, those blocks
say **Needs** and the voice's name. Both people need Scribecue 0.83 or later.

Google Cloud and Amazon Polly packaging sends text to them and can use your quota or incur charges.
The video is sent separately. Keys stay private unless you explicitly include a separate review key.

Original readings keep their full length, including overlapping tails. Moving a block
reuses its saved audio. Resizing also reuses it unless you change the reading speed;
the inspector warns when a reading runs past the block’s end.

### New readings

For an editable package with Google or Amazon Polly voices, a changed block is read when you finish
editing it, as in Write mode. This covers new wording, a new speed, and blocks you add.

- The new reading uses the block’s original voice. Added blocks use the package’s.
- Change the words back, and the block uses the original reading again, with its length.
- The voice list is hidden for these blocks, since a new voice would need a fresh package.
- Readings are saved, so they replay offline, after moving a block, or after reopening.
- Deleting a block makes no request. Undo restores the original audio.

Press V to hear a block. **Hear previous reading** plays the original alone.

![A new reading beside the original reading](../docs/screenshots/qc-google-rewrite.png)

Readings use the reviewer’s own key first. If it fails, Scribecue asks before using the
writer’s separate key in the package. If there’s no key of your own, the package’s is used.
Without either, the block says **Needs a Google key** or **Needs an AWS key**. Packages with
readings for added blocks need Scribecue 0.72 or later. Packages with new Amazon Polly
readings or an AWS key need the version that added them.

To supply a key, turn on **Allow reviewers to edit blocks**, then **Include a separate
Google review key** or **Include a separate Amazon Polly review key** during export. Paste a
new key made for this review; your main key is never filled in. Anyone with the package can
read the included key. Delete it when the review is done. See
[Google keys](GOOGLE-VOICES.md#keys-for-qc-reviews) and
[AWS keys](POLLY-VOICES.md#keys-for-qc-reviews).

New readings send the changed text to Google or Amazon and need internet. Playing saved audio,
moving a block, or changing its volume makes no request. A block changed to another voice
says **New voice · needs a fresh package**. To hear it, ask the writer for a fresh package; the review key isn't used for it. Piper blocks are read again by your computer after any change. Kokoro blocks still need a fresh package
or an explicitly chosen approximate preview after wording or speed changes.

Press **Save** as you work. When you're done, send the saved package back to the writer.
It keeps your comments, fixes and new readings. If browser recovery can't restore its
audio, reopen the package before saving.

### Checking a narration WAV

With the script open, open a narration WAV or zip exported by Scribecue. Scribecue compares the
script and timings stored with the recording against the project you have open. It lists
differences and says if the recording file was changed outside Scribecue.

With extended blocks, the same window can make an extended video that stops for the
narrator's own pauses. See [An extended video for the narration](RECORDING.md#an-extended-video-for-the-narration).

**Were all the words read?** Click **Check the words…** there. Whisper listens to each block's
narration and lists any with words missing, or with no narration. **Play** each one, then
choose **Comment** to leave a note on its block. It needs
[speech to text](TRANSCRIBING.md#setting-it-up) set up, and understands English.

Neither checks pronunciation or sound quality.
Opening that WAV runs the comparison rather than playing it against the video. For a
listening pass with comments, ask for the review video with narration mixed in.
See [Checking the narration](RECORDING.md#checking-the-narration).

## Work through the programme

Play a scene before judging individual blocks, then return to anything that needs a
closer listen. Read each block alongside the picture and sound.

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

Typing a comment uses the normal typing keys. `Space` inserts a space there. Use the
play/pause control under the video, or close the drawer with `Esc` before using playback
shortcuts. Finish with a pass at normal speed, even if you slowed down difficult sections.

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

Press `Alt+Shift+K` when a script arrives. If the list is long, you can send it back before
you spend time on it. See [Checking spelling and grammar](GETTING-STARTED.md#checking-spelling-and-grammar).

## Save and return the review

1. Press `Ctrl/Cmd+S`. Check the project no longer has an unsaved-changes dot beside its name.
   If it says **autosave paused**, click it to allow saving, or save a new copy.
2. Send the file you saved: the `.scribecueqc` package or the `.scribecue` project.
   Include changed media only if you've agreed to supply it.
   With a QC package open in QC, there's no Export. SRT and WebVTT can't carry comments.
3. Say which source project and picture cut you reviewed. State whether you changed
   the script or timings, and whether any checks remain unfinished.

Chrome and Edge can save back to a chosen file. Other browsers download a copy on each
save; return the newest download. Browser recovery alone doesn't give the next person a file.
[Saving](GETTING-STARTED.md#saving) has the details.

Keep each returned package until the findings are combined. Use
[Compare a returned review](#compare-a-returned-review) to bring changes together.
Opening a file normally replaces the current review.

Files and comments stay on your computer until you share them. A person receiving a
project can read its resolved comments and any saved programme notes too. Online voices
send text to their provider, and AI help can send text and frames when you use it. Follow
the programme's sharing rules; use local voices when needed. [Privacy](../README.md#privacy)
explains what each optional service sends.

## Compare a returned review

1. Open your saved authoring `.scribecue` project, then switch to **QC**.
2. Click **QC** under the video, then **Compare returned review**.
3. Choose the returned `.scribecueqc` package.
4. If the reviewer changed any blocks, **Pending review** opens above the script.
   Click a change to see your version and theirs. The timeline outlines where theirs would go.
5. Click ✓ to accept a change, or ✗ to keep yours. The next change opens by itself.
   To adjust a change before accepting it, edit the returned wording, start or end.
   This accepts it with your edits. **Use as returned** undoes them.
6. To decide the remaining ones at once, use **Accept the rest** or **Reject the rest**.
7. Click **Accept review** (**Save combined review** for a QC package). Your choices and the
   reviewer's comments are applied together.

Each change says who returned it, if they saved a name. After you accept, an open block
shows who changed it last.

Comments need a choice only if you and the reviewer changed the same comment.
Changes marked **Both changed** are blocks you also edited.
A split or merge shows as more than one change, so accept or reject them together.
**Close** stops without changing anything. Switch to **Blocks** to check the script meanwhile.
Choices aren't kept if you reload the page. Compare the review again to pick up where you left off.

![Pending review with a moved block outlined on the timeline](../docs/screenshots/qc-compare.png)

Accepting saves the comments and permitted corrections into your authoring project.
The header says **Authoring project**: you can make fixes in QC with the comments open,
or switch to Write. The reviewer’s package keeps its original permission.

![Accepting returned feedback into the authoring project](../docs/screenshots/qc-accept.png)

Original readings stay available in QC on this computer. Changed wording keeps its
previous reading until you make fresh audio. Save and Save As keep the readings reference.
Keep the returned QC package: the authoring file does not contain its audio.

If you reopen the project elsewhere, click **QC → Locate original readings** and choose
that package. This restores the readings without replacing your current script or comments.
The reference does not depend on the package’s filename.

![An editable authoring project with the reviewer’s comments](../docs/screenshots/qc-authoring.png)

For combining two QC packages, open the original package instead. The final button is
**Save combined review**. The result remains a QC package with its existing permission.

Cancelling or a failed save leaves your current work unchanged. In a browser that
downloads files, open the accepted project or combined package yourself after saving.
The reviewer’s listening preferences do not replace the writer’s settings.

Both files need the same saved starting point. For an older package, or a review whose
starting point is no longer kept in the working project, export a new QC package.
Changed permission or original audio is refused. Comments-only returns can bring back
comments, not script or timing changes. This checks the file handoff, not reviewer identity.

## QC keys

These are the default keys when you're outside a text field. `Ctrl/Cmd` means Ctrl on
Windows and Linux, and Cmd on Mac. Alt is Option on Mac. For custom layouts and keys
while typing, see [Keyboard shortcuts](SHORTCUTS.md).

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
