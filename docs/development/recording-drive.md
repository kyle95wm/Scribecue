# Recording files through Google Drive

The goal: the writer sends a narrator one small file, once. The video and every later
version of the script reach the narrator through the writer's Google Drive.

Not built. Decided with Kyle on 2026-12-16.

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
| The video | Sealed in pieces, exactly as a shared project's video. |
| The latest recording file | The same JSON as `.scribecuerec`, sealed as one piece. Updated in place, so its id never changes. |

### In the recording file

Two new fields. `RECORDING_FORMAT` stays at 1: older copies of Scribecue skip fields they
don't know, and open the file as now. Raising the number would make them refuse it.

```
"drive": { "id": "<Drive id of the latest recording file>", "key": "<its key>" },
"video": { "id": "<Drive id of the video>", "key": "<its key>" }
```

`media` stays as it is, so the video check is unchanged. `fromRecordingFile` reads both
fields and checks them (`readVideoInfo`'s rules), dropping anything malformed.

### In the writer's project

`S.recording` (`{ id, version, sent }`) also keeps `drive` and `video`, so the next export
updates the same files. It's saved in `.scribecue` with the rest.

### In the narrator's session

`session.json` already keeps the current recording file. It keeps the two fields with it,
so a copied folder or a session package still knows where updates come from.

## The writer

### Exporting

In **Export → Recording file**, one more row:

| Control | What it does |
|---|---|
| **Send through Google Drive** | An on/off button (`aria-pressed`). Shown only with Drive connected and `GOOGLE_API_KEY` set. Remembered for the project. |

With it on, **Save the file**:

1. Checks Drive has room (`driveSpace`, `driveRoom`) the first time, for the video.
2. Uploads the video, the first time only, in the worker, with progress in `#jobBox`.
3. Uploads the recording file: new the first time, updated in place after that.
4. Saves the `.scribecuerec` file as now. The narrator needs it the first time. After that,
   it's a spare.

The toast says what happened: "Sent version 3 through Google Drive: 4 pickups. The
narrator gets it next time Scribecue checks."

- **Recording file first, video still uploading:** the recording file isn't sent until the
  video is in. A narrator should never be told to download a video that isn't there.
- **A changed video** (another name or length than the one sent): the dialog says so, and
  offers **Send this video instead**. The old one is deleted once the new one is in.
- **Start over** (`recFileFresh`) makes new Drive files. The old recording file is
  replaced with a note that it's ended, so the old narrator's Scribecue can say so.
- **Another computer, same Google account:** Scribecue made the files, so `drive.file`
  lets it update them.
- **Another Google account:** Scribecue can't update them. It offers to send new ones.
  The narrator needs that recording file by hand once. Takes carry over: the project id is
  the same.

### Stopping

**Stop sending through Google Drive**, in the same dialog, deletes both files. The narrator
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

When the version is newer than the session's:

- A toast: "Version 3 is ready: 4 pickups." Clicking it updates.
- An indicator under the video, `NEW VERSION`, until it's applied. It's an `#ind`
  indicator, as the others.
- **Update** goes through the same path as opening a newer recording file into a session
  now: the script is replaced, takes are matched with `relink`, pickups are listed.

| What Drive gives | What happens |
|---|---|
| The same version | Nothing. |
| An older version | Nothing. The session keeps its own. |
| A different project id | Refused, as a different project's recording file is now. |
| The "ended" note | A toast: the writer started a new recording file, and to ask them for it. Checks stop. |
| Nothing (deleted, offline, refused) | Nothing, quietly. The narrator keeps working on what they have. |

### What doesn't change

- Takes stay in the narrator's session folder. Nothing they record goes to Drive.
- Packaging a session, copying the folder, exporting, alts: all as now.
- Offline, everything works on the last version received.

### The kept video

Videos downloaded for shared projects are tidied when their project is no longer shared
(`tidyKeptVideos`). A recording's video is kept for its recording project id instead, and
goes when its recording is deleted in **Settings → Storage**, or when the writer replaces
it.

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
- The narrator's checks are one small fetch. Recheck that a check doesn't land mid-take.
- Applying an update costs the same as opening a recording file now. Time it on a two-hour
  script at 6×.

## Tests

- `tests/recording.test.mjs`: the new fields written and read; malformed ones dropped; a
  file without them still opens; `RECORDING_FORMAT` still 1.
- A test for choosing what an update does (the table above), with no network.
- `scripts/shared-video-smoke.mjs`, or a new smoke beside it, with Drive stood in for:
  export, download, a second version arriving, stop sending.
- `scripts/fit-check.mjs`: the recording file dialog with the new rows, at 900 × 500.

## Not checked against real Drive

As for the shared video:

- Downloading an "anyone" file with only an API key.
- Whether Drive or the browser caches `alt=media`, so a new version is missed. If so, add
  a query string that changes each time, or read `modifiedTime` first.
- Updating a file's content in place keeps its id and its "anyone" permission.
- How many checks the API key allows across every narrator: one a few minutes each should
  be well inside it.

## Guides to update when it's built

- `Guides/RECORDING.md`: How it works, Making the recording file, and a short part for
  narrators on downloading the video and updates.
- `Guides/SHARING.md`: remove "Narrators still need their own copy".
- `local-guides/Recording.md`, then rebuild its PDF.
- The tour, if a Record mode step mentions opening the video or a new recording file.

## Open questions

| Question | Suggested |
|---|---|
| How often to check | Every 5 minutes, and on focus. |
| Save the `.scribecuerec` file on every export, or only the first? | Every export. It's a spare for narrators on an older Scribecue. |
| Update by itself, or ask? | Ask, with the toast and indicator. The narrator may be mid-block. |
| Send a smaller copy of the video, such as 720p? | Not now. The writer can open a smaller copy before exporting. |
