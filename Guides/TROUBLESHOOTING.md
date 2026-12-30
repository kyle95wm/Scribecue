# Troubleshooting

Common problems, and a few odd ones, with what to do. Each guide also has its own list
for its part of Scribecue: see [More help](#more-help).

## Contents

- [Browser and computer](#browser-and-computer)
- [Video and sound](#video-and-sound)
- [Saving and your work](#saving-and-your-work)
- [Voices](#voices)
- [Recording](#recording)
- [Working offline](#working-offline)
- [QC](#qc)
- [More help](#more-help)
- [Reporting a problem](#reporting-a-problem)

## Browser and computer

| Problem | What to do |
| --- | --- |
| A notice says the browser is missing features | Use Chrome or Edge. The notice lists what won't work in this browser. |
| It won't open on a phone or tablet | Use a laptop or desktop. Scribecue needs a keyboard, a bigger screen and a mouse or trackpad. |
| Everything is slow, or the video stutters | See [On a slower computer](GETTING-STARTED.md#on-a-slower-computer). |
| "Couldn't copy: the browser blocked clipboard access" | Allow the clipboard for Scribecue in the browser's site settings, or copy the text by hand. |

## Video and sound

| Problem | What to do |
| --- | --- |
| The video won't play, mostly on Linux | Some Chromium builds can't play MP4. See [If a video won't play](GETTING-STARTED.md#if-a-video-wont-play). |
| "Browsers can't open .m2ts files" | This applies to TS, M2TS, AVI, WMV and MPG in any browser. Make an MP4 copy. See [If a video won't play](GETTING-STARTED.md#if-a-video-wont-play). |
| The picture sticks or flashes green while the sound carries on | The graphics chip may be failing to play it. See [If the picture freezes](GETTING-STARTED.md#if-the-picture-freezes). |
| The video plays, but there's no sound or waveform | Wait for **Getting the sound ready** to finish, if it shows. DTS and TrueHD don't play in most browsers. See [If a video has no sound](GETTING-STARTED.md#if-a-video-has-no-sound). |
| "No waveform: the audio track is silent" | Choose another track in the **Audio** picker under the video. |
| "Can't play track 2 on its own" | The browser can't play that track's format by itself, such as Vorbis. Choose another track, or convert the file. |
| On a Mac, a video "could not be read", or "has no supported sources" | macOS may be keeping the browser out of its folder, even when projects there open. In **System Settings → Privacy & Security → Files and Folders**, turn on that folder for your browser. Then quit the browser and open the video again. |
| A large file won't open | Use MP4, MOV, M4A, MKV, WebM or WAV. Other formats must be under 2 GB. |
| The video is gone after an update | Updating reloads the page. Click **Reopen**, or open the video with `Ctrl/Cmd+Shift+O`. |

## Saving and your work

| Problem | What to do |
| --- | --- |
| Saving downloads a new copy each time | That's Safari and Firefox. Use Chrome or Edge to save straight back to the file. |
| It says **autosave paused** | Click it. After a reload, the browser asks again before Scribecue may save to the file. |
| The video doesn't reopen with the project | Click **Reopen**. If the video has moved or changed, open it with `Ctrl/Cmd+Shift+O`. |
| Blocks and settings are gone, in Docker | Open Scribecue at the same address and port as before. Each address keeps its own work. |
| Moving to another browser or computer, or between the web version and Docker | Save your projects and export your settings. See [Moving your work](INSTALL.md#moving-your-work). |
| Google Drive won't connect | Allow pop-ups for Scribecue. Use the web version, or Docker at `localhost:8484` or `9484`: Google refuses other addresses. |
| A project in Google Drive was saved as "Name (2)" | It changed on another computer, and this window had changes it didn't. The copy has this window's changes. Updating from 0.134.1 or older also makes one copy. Open each, and keep the one you want. See the next row to tidy up. |
| A copy you deleted in Google Drive comes back | Scribecue saved your work there again, so it isn't lost. To tidy up, start with **File → Close**. Then delete the copies you don't want in Drive, and rename the one you keep. Open it with **File → Open from Google Drive**. |
| "Its video isn't in the Google Drive connected here" | It was deleted, or it's in another Google account. Connect that account in **Settings → Google Drive**, or open your own copy of the video. |
| "Takes not in Drive", in Record mode | Click it to see why, then **Try again**. Your takes are safe on this computer. Is your Drive full? Free up space first. |
| Settings from another browser haven't arrived | They're used when Scribecue opens again. In **Settings → Google Drive**, click **Reload now**. |
| Worried the browser may clear your work | In **Settings → Offline and storage**, click **Keep it safe**. Saving a project keeps it safe either way. |
| Started a new project by mistake | Press `Ctrl/Cmd+Z` to bring the blocks back, or open the project again from **File, Recents**. |

## Voices

| Problem | What to do |
| --- | --- |
| "This block has no text to read yet" | Type the line. Notes in [square brackets] aren't read. |
| A project's voice isn't available | Scribecue reads with another voice and says which. The project keeps its own voice for later. |
| "Piper isn't answering" or "Kokoro isn't answering" | The container isn't running. See [Running it yourself](INSTALL.md#if-something-goes-wrong). |
| "The Piper voice couldn't read that block" | Reload the page. |
| "Made 8 of 10 readings" | Some readings failed. Try again in a moment. |
| An online, Google or Amazon Polly voice won't read while offline | Choose a voice on your computer, or a Piper voice, in Settings. |
| Timings change on another computer | Another voice can take a different time to read. Send a [QC package](QC.md#make-a-portable-qc-package) instead, and use the same Piper voice on both. |

Keys and billing have their own lists: see [Google voices](GOOGLE-VOICES.md#if-something-goes-wrong) and [Amazon Polly voices](POLLY-VOICES.md#if-something-goes-wrong).

## Recording

| Problem | What to do |
| --- | --- |
| "Scribecue needs permission to use the microphone" | Allow the microphone for Scribecue in the browser's site settings, then try again. |
| Takes sit late against the picture | Bluetooth headphones delay the sound. Use wired ones, or run the [sync test](RECORDING.md#keeping-takes-in-sync). |
| "That take is too loud" | Lower your interface's gain and record the block again. The export won't go ahead with it. |
| "Couldn't keep the take" | The disk or the browser's storage may be full. Export the narration, then delete takes you don't need. |
| Takes are gone after clearing browser data | Takes kept in the browser go with its data. Keep them in a folder instead: see [Where takes are kept](RECORDING.md#where-takes-are-kept). |
| "Resume in" shows under the video | The browser asks again after a reload. Click it, then **Allow**. |
| A recording's video is gone | The writer stopped sending it, so it was removed after 14 days unopened. Open your own copy with Ctrl/Cmd+Shift+O. |
| `NEW VERSION` shows under the video | The writer sent a new version of the recording file. Click it to update. Takes carry over. |
| Running out of space | Delete videos you've finished with: **Settings → Offline and storage** (**Storage** in Docker), **Delete…** next to **Downloaded videos**. |

## Working offline

| Problem | What to do |
| --- | --- |
| "Scribecue isn't ready to work offline yet" | Click it to see why. Usually, reload once while online. |
| A voice won't download: **couldn't reach Hugging Face** | Your network may block huggingface.co, as some workplaces do. Try another network. Voices you already have still work. |
| A Piper voice or speech to text doesn't work offline | Download it first, while online. **Settings → Offline and storage** shows what's ready. |
| AI help doesn't work offline | Online providers need a connection. Ollama, on your computer, works offline. |

## QC

| Problem | What to do |
| --- | --- |
| "This review allows comments only" | The writer chose that when making the package. Ask for an editable one if you need to change blocks. |
| "Making a QC package needs browser disk storage" | Use a current Chrome or Edge. |
| "No matching original reading for this block" | The block changed since the package was made. Ask the writer for a new package. |
| The original readings are missing after a reload | Open the QC package again. |
| **Needs** and a voice's name under a block | Click **QC** under the video, then **Get the voices this review needs**. |

More in [QC review](QC.md#common-problems).

## More help

Each guide has a list for its own part:

- [Transcribing and speech to text](TRANSCRIBING.md#if-something-goes-wrong)
- [AI help](AI.md#if-something-goes-wrong)
- [Google voices](GOOGLE-VOICES.md#if-something-goes-wrong)
- [Amazon Polly voices](POLLY-VOICES.md#if-something-goes-wrong)
- [Running it yourself with Docker](INSTALL.md#if-something-goes-wrong)

## Reporting a problem

Found a problem that isn't here? Report it with the diagnostics:

1. Open **Settings**, then **Diagnostics**.
2. Click **Copy**.
3. Open the [bug report form](https://github.com/kyle95wm/Scribecue/issues/new?template=bug_report.yml)
   and paste it into **Diagnostics**.

![Settings, at Diagnostics: the report, with buttons to include file names, save it or copy it](../docs/screenshots/diagnostics.png)

- **What they show:** your browser, the video, an outline of the project, how playback is going,
  recent errors and what you did just before. With Docker, they also say whether Piper, Kokoro,
  Whisper and ffmpeg are answering.
- **Issues are public,** so read the diagnostics before you post them. Scribecue sends nothing
  itself, and leaves file names out unless you click **Include file names**.
- **A problem while you work,** such as a slow jump? Open the diagnostics straight after it
  happens, before reloading the page.
- **Using Claude Code or Codex** in a copy of Scribecue? Paste the diagnostics and ask it to help
  you report the problem. You approve the report before it's sent.
