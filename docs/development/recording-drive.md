# Recording files through Google Drive

The goal: the writer sends a narrator one small file, once. The video and every later
version of the script reach the narrator through the writer's Google Drive.

Built, in six steps (#185 to #190), with the guides. Kyle agreed the design and the choices
under Decided on 2026-12-16. Not yet tried against real Google Drive.

## The problem

Today the writer sends two things, and sends again for every fix:

| Pain | Today |
|---|---|
| Sending the video | It's large, and goes separately, by WeTransfer, Drive or a USB stick. |
| Keeping them matched | The narrator can open the wrong video or an old recording file. |
| Pickups | Each fix is a new recording file to send and explain. |
| Setting up a new narrator | Which files to open, in what order, and where takes go. |

Getting the narration back isn't part of this. Kyle uses a Dropbox submission link for it.

## The idea

A recording file that keeps itself current.

1. The writer exports a recording file with **Send through Google Drive** on.
2. Scribecue uploads the video and the recording file to the writer's Drive, encrypted.
3. The writer sends the narrator the small `.scribecuerec` file, once.
4. The narrator opens it, and clicks **Download the video**.
5. For a fix, the writer exports again. The narrator's Scribecue finds the new version and
   offers it, with its pickups.

## Why this, and not a narrator link

A **Can record** share link was considered. This does most of what it would, with less:

- **The relay doesn't change.** No new role, no deploy.
- **The narrator sees only their script,** not the project's comments or pending review.
- **The narrator needs no Google account.** Only the writer connects Drive.
- **It reuses the shared video** (`sharedvideo.js`, `sharedvideo-worker.js`) as it is.

It doesn't send progress back, or let the narrator comment. A link could add those later.

This reverses the 2026-11-16 pick that the shared video is "not for narrators' recording
files".

## What goes where

### In the writer's Drive

Both in the Scribecue folder, both readable by anyone with the id, as the shared video is.
Neither is any use without its key.

| File | What it is |
|---|---|
| The video | Usually a smaller copy (see below). Sealed in pieces, exactly as a shared project's video. |
| The latest recording file | The same JSON as `.scribecuerec`, sealed as one piece. Updated in place, so its id never changes. |

### In the recording file

Two new fields. `RECORDING_FORMAT` stays at 1: older copies of Scribecue skip fields they
don't know, and open the file as now. Raising the number would make them refuse it.

```
"drive": { "id": "<Drive id of the latest recording file>", "key": "<its key>" },
"video": { "id": "<Drive id of the video>", "key": "<its key>",
           "name": "<the copy's name>", "size": <bytes>, "duration": <seconds> }
```

`media` stays as it is: the writer's own video. `video` describes the copy sent, which may
be smaller. `fromRecordingFile` reads both fields and checks them (`readVideoInfo`'s rules),
dropping anything malformed.

The video check (`sameVideo`, by name and length) accepts either the writer's video or the
copy sent. A narrator on their own full copy still passes.

### In the writer's project

`S.recording` (`{ id, version, sent }`) also keeps `drive` and `video`, so the next export
updates the same files. It's saved in `.scribecue` with the rest.

### In the narrator's session

`session.json` already keeps the current recording file. It keeps the two fields with it,
so a copied folder or a session package still knows where updates come from.

## A smaller video

Narrators don't need a sharp picture: they aren't checking it. A smaller copy is quicker to
upload and download, and uses less of the writer's Drive and the narrator's disk.

**When:** the video is taller than 720 px, or more than about 4 Mbit/s (1.8 GB an hour).
Then the dialog offers a smaller copy, and it's on at first.

| Control | Choices |
|---|---|
| **Video for the narrator** | **Smaller (720p)**, or **As it is**. Shows the sizes: "About 1.1 GB instead of 9.6 GB." |

**Making it, with ffmpeg in Docker:** the same job as a burnt-in copy (`ffmpeg/server.py`,
`burn`), with nothing burnt in, scaled to 720 px high. Two changes to that job:

- A `crf` it accepts, so the narrator's copy can use 26 rather than 20. Smaller, and still
  clear enough to read faces and lips.
- Nothing else: H.264, stereo AAC at 192 kbit/s, `+faststart`. The sound stays good:
  narrators need to hear the dialogue they're reading between.

It runs in `#jobBox`, with progress and Stop. The finished copy is fetched from Docker into
the browser's own storage (`narrator-copies` in OPFS), sent from there, then deleted. Nothing
of it is held in memory.

**Without ffmpeg in Docker:** as for other exports, the dialog gives the ffmpeg command to
run (see Running ffmpeg yourself), and **Choose the smaller copy…** to pick the result.
Saving waits until one is chosen, or **As it is** is.

**Keeping sync:** takes are placed by time, so the copy must start and end where the video
does. After making or choosing it, Scribecue compares its length with the video's. More
than 0.1 s apart, the same as the narrator's own video check, and it refuses, and nothing is
sent. (A frame was too strict: containers can end the sound a frame or two after the
picture.)

**Not sending it twice:** the project keeps `source`, the video the copy was made from. While
that video is open, the copy counts as sent.

A video that's already small is sent as it is, with no choice shown.

## The writer

### Exporting

In **Export → Recording file**, one more row:

| Control | What it does |
|---|---|
| **Send through Google Drive** | An on/off button (`aria-pressed`). Shown only with Drive connected and `GOOGLE_API_KEY` set. Remembered for the project. |

With it on, **Save the file**:

1. Checks Drive has room (`driveSpace`, `driveRoom`) the first time, for the video.
2. Makes the smaller copy, if chosen, then uploads the video, the first time only, in the
   worker, with progress in `#jobBox`.
3. Uploads the recording file: new the first time, updated in place after that.
4. Saves the `.scribecuerec` file as now. The narrator needs it the first time. After that,
   it's a spare.

The toast says what happened: "Sent version 3 through Google Drive: 4 pickups. The
narrator gets it next time Scribecue checks."

- **Recording file first, video still uploading:** the recording file isn't sent until the
  video is in. A narrator should never be told to download a video that isn't there.
- **A changed video** (another name or size than the one sent): the note under the button
  says it sends the new one in its place. The old one is deleted once the version is in.
- **Start over** (`recFileFresh`) makes new Drive files. The old recording file is
  replaced with a note that it's ended, so the old narrator's Scribecue can say so.
- **Another computer, same Google account:** Scribecue made the files, so `drive.file`
  lets it update them.
- **Another Google account, or the file deleted from Drive:** Scribecue can't update it, so
  it makes a new one, and the toast says to send the narrator the new recording file. Takes
  carry over: the project id is the same.
- **Anything fails:** nothing is saved, the version isn't used, and whatever this send made
  in Drive is deleted again.

### Stopping

**Stop sending**, beside the button, asks first, then deletes both files. The narrator
keeps what they have, and is told no more versions will come.

## The narrator

### First open

1. Open the `.scribecuerec` file, as now.
2. If its `video` isn't in this browser yet, the empty video area shows **Download the
   video**, as for a shared project (`showSharedOffer`).
3. The download goes to the browser's own storage, resumes if it stops, and then opens.
4. Choose a folder for takes, as now.

A narrator who already has the right video open gets no offer. The check is the same as now.

### New versions

Scribecue fetches the latest recording file from Drive (`alt=media` with the API key):

- when the recording opens,
- every 5 minutes while the page is showing,
- when the window comes back into focus.

It's a few KB. **Never while a take is recording or armed.** A check that's due waits.

When the version is newer than the session's, and the recording has just opened, it's applied
straight away. A toast says so: "Updated to version 3, the latest in the writer's Google
Drive. 4 pickups to record." Nothing is mid-take then, and takes carry over. A narrator who
opens an old copy of the file still records against the latest. If a dialog is open, it's
offered instead, as below.

Once the recording is open, it's offered:

- A toast: "Version 3 of the recording file is ready, with 4 pickups." Clicking it updates.
- An indicator under the video, `NEW VERSION`, until it's applied. It's an `#ind`
  indicator, as the others.
- **Update** goes through the same path as opening a newer recording file into a session
  now: the script is replaced, takes are matched with `relink`, pickups are listed.
- If the new version sent a different video, the narrator is offered it after the update.
  The open video isn't swapped by itself.

| What Drive gives | What happens |
|---|---|
| The same version | Nothing. |
| An older version | Nothing. The session keeps its own. |
| A different project id | Nothing. It can't happen unless the file was tampered with. |
| A file that can't be opened | One toast, to tell the writer. The narrator carries on. |
| The "ended" note | A toast: the writer started a new recording file, and to ask them for it. Checks stop. |
| Nothing (deleted, offline, refused) | Nothing, quietly. The narrator keeps working on what they have. |

### What doesn't change

- Takes stay in the narrator's session folder. Nothing they record goes to Drive.
- Packaging a session, copying the folder, exporting, alts: all as now.
- Offline, everything works on the last version received.

### Removing downloaded videos

A downloaded video is about 1–2 GB, in the browser's own storage, where the narrator can't
see it. Scribecue removes it once it's no longer needed.

**A video is removed when both are true:**

1. **The writer has stopped sending it.** Drive gives a definite answer: the recording
   file is gone (404), it's the "ended" note, or it now points to another video.
2. **The narrator hasn't opened the recording for 14 days,** and it isn't open now.

**Never on a guess.** Offline, a network error, a refusal (403, 429) or a server error
(5xx) mean "don't know". A video is only removed after two answers of "gone", at least a
day apart.

**When Scribecue checks:** once a day, soon after the page opens, when it's online and
idle. One small fetch per downloaded video, a few KB each. So a narrator who never opens
the recording again still has it cleared, the next time they use Scribecue for anything.

**What Scribecue keeps track of,** for each downloaded video, in `localStorage` beside
`scribecue.sharedVideos`:

```
{ video: "<Drive id>", recording: "<Drive id of the recording file>", project: "<recording project id>",
  name, size, opened: <time>, gone: <time first seen gone, or null> }
```

`opened` is updated whenever the recording opens. `gone` is cleared if Drive answers again.

**Other times a video goes:**

| When | What happens |
|---|---|
| The writer sends another video | The old copy goes once the new one is fully downloaded and the old one isn't open. No 14 days: the recording uses the new one. |
| The narrator deletes a recording's takes in **Settings → Storage** | Its video goes with them, unless it's open. |
| The narrator deletes it by hand | **Settings → Storage** has a **Downloaded videos** row. **Delete…** lists every downloaded video, shared projects' too, with its size and what it's for. One that's open can't be chosen. |
| The browser's data is cleared | It's gone, with everything else. Opening the recording offers the download again, if the writer still sends it. |

**What the narrator is told:**

- When they open a recording the writer stopped sending, or started over: a toast saying
  so, ending "The video will be removed from this browser after 14 days without being
  opened."
- When one is removed: a toast, "Removed the video Film.mp4, 1240 MB, from this browser.
  The writer stopped sending it."
- Opening the recording after that: the toast says the video was removed and to open their
  own copy. The video area offers **Reopen** for it, if the browser remembers it, and no
  download. Takes aren't touched.

**Takes are never removed by this.** They're in the narrator's folder, and only the
narrator deletes them.

Shared projects' videos keep their own rule (`tidyKeptVideos`): removed once the project
isn't shared with this browser.

## Security

- **Google holds only sealed data.** The keys travel in the recording file, never to Drive.
- **Whoever has the recording file can read the script and the video,** as now. New: they
  also get later versions. Say so in the export dialog's tooltip.
- **To cut someone off,** stop sending, or start over. Their copy stops updating.
- **The recording file keeps one key for every version,** since the key is in the file the
  narrator already has. So its nonce can't be a piece number, as the video's is: that would
  repeat with each version. Each upload gets a random 12-byte nonce, stored at the start of
  the Drive file. Its extra data is `scribecue-recording:<project id>`, so a file from
  another project can't be swapped in.

## Existing work

- **A narrator mid-project isn't affected.** Their files have no new fields. If the writer
  turns this on for a project already being recorded, the next version carries the fields,
  the narrator's video already matches, and no download is offered.
- **Safest for a project already underway:** leave it off until it's done.
- **Older Scribecue:** opens the new files as plain recording files.

## Slower computers

- Sealing and uploading the video already run in a worker. Recheck at 6×: no long tasks.
- The smaller copy is made by ffmpeg in Docker, off the page. The page only shows progress.
- The daily check for removing videos: one fetch each, after the page is idle.
- The narrator's checks are one small fetch. Recheck that a check doesn't land mid-take.
- Applying an update costs the same as opening a recording file now. Time it on a two-hour
  script at 6×.

## Tests

- `tests/recording.test.mjs`: the new fields written and read; malformed ones dropped; a
  file without them still opens; `RECORDING_FORMAT` still 1.
- A test for choosing what an update does (the table above), with no network.
- A test for when to offer a smaller copy, and for refusing one of a different length.
- A test for when a downloaded video is removed: each answer from Drive, the two-answer
  rule, the 14 days, open now, and a replaced video.
- `tests/test_ffmpeg_server.py`: the `crf` the burn job now accepts.
- `scripts/recording-drive-smoke.mjs`, with Drive stood in for: export, download, a second
  version arriving, a reload with no download, starting over, stop sending.
- `scripts/fit-check.mjs`: the recording file dialog with the new rows, at 900 × 500.

## Not checked against real Drive

As for the shared video:

- Downloading an "anyone" file with only an API key.
- Whether Drive or the browser caches `alt=media`, so a new version is missed. If so, add
  a query string that changes each time, or read `modifiedTime` first.
- Updating a file's content in place keeps its id and its "anyone" permission.
- How many checks the API key allows across every narrator: one a few minutes each should
  be well inside it.

## Guides

Updated in step 6: `Guides/RECORDING.md`, `Guides/SHARING.md`, `Guides/GETTING-STARTED.md`,
`Guides/TROUBLESHOOTING.md`, `local-guides/Recording.md`, and the tour's privacy step. Kept
here, the list they came from:


- `Guides/RECORDING.md`: How it works, Making the recording file, and a short part for
  narrators on downloading the video and updates.
- `Guides/SHARING.md`: remove "Narrators still need their own copy".
- `Guides/TROUBLESHOOTING.md` or **Settings → Storage**'s text: downloaded videos, and when
  they're removed.
- `local-guides/Recording.md`, then rebuild its PDF.
- The tour, if a Record mode step mentions opening the video or a new recording file.

## Decided

| Question | Decided |
|---|---|
| How often to check | Every 5 minutes, and on focus. |
| Save the `.scribecuerec` file on every export, or only the first? | Every export. It's a spare for narrators on an older Scribecue. |
| Update by itself, or ask? | By itself when the recording opens, including an old copy of the file or Scribecue reopening. Ask while it's open, with the toast and indicator: the narrator may be mid-block. Kyle changed this on 2026-12-16. |
| Size of the smaller copy | 720p at CRF 26. 540p if Drive space turns out tight. |
| When to offer it | Taller than 720 px, or above about 4 Mbit/s. |
| Burn the timecode into the narrator's copy? | No. The burn job can, if narrators ask. |
| Days unopened before removing a video the writer stopped sending | 14. |
