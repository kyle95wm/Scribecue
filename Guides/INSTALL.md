# Running Scribecue yourself

Most people don't need this: the web version at **<https://scribecue.kyleadvoice.ca/>**
works in Chrome or Edge with nothing to install.

Run Scribecue yourself with Docker to keep everything on your own computer, the app
included, or to run Piper, Kokoro, Whisper or Ollama in containers next to it.
[Features](../FEATURES.md) lists what works where.

## Contents

- [What you need](#what-you-need)
- [Install](#install)
- [Starting and stopping](#starting-and-stopping)
  - [Installing it as an app](#installing-it-as-an-app)
- [Optional extras](#optional-extras)
  - [Natural-sounding voices (Piper)](#natural-sounding-voices-piper)
  - [More lifelike voices (Kokoro)](#more-lifelike-voices-kokoro)
  - [Speech to text (Whisper)](#speech-to-text-whisper)
  - [The full mix in the video (ffmpeg)](#the-full-mix-in-the-video-ffmpeg)
  - [Ollama in Docker](#ollama-in-docker)
- [On another computer](#on-another-computer)
  - [With Tailscale](#with-tailscale)
  - [With Caddy](#with-caddy)
  - [What changes](#what-changes)
- [Moving your work](#moving-your-work)
  - [Syncing settings](#syncing-settings)
- [Updating](#updating)
  - [Trying the next version](#trying-the-next-version)
  - [If you used the takes container](#if-you-used-the-takes-container)
- [If something goes wrong](#if-something-goes-wrong)
- [Development](#development)
  - [Running it without Docker](#running-it-without-docker)
  - [Checks](#checks)
  - [Trying a slower computer](#trying-a-slower-computer)
  - [Releasing](#releasing)
  - [Screenshots and voice samples](#screenshots-and-voice-samples)
  - [Claude Code and Codex skills](#claude-code-and-codex-skills)
  - [Running your own copy](#running-your-own-copy)

## What you need

Three free things:

- **[Docker Desktop](https://www.docker.com/products/docker-desktop/)**, which runs
  Scribecue.
- **[Git](https://git-scm.com/downloads)**, to download Scribecue and its updates.
- **A recent Chrome or Edge**, to use Scribecue in.

Install any you don't have yet:

| System | How |
|---|---|
| Windows | In PowerShell, run `winget install --id Docker.DockerDesktop -e`, then `winget install --id Git.Git -e`. Open a new PowerShell window afterwards. |
| Mac | Download Docker Desktop. Git is usually there already: if not, typing `git` in Terminal offers to install it. |
| Linux | Docker Desktop, or Docker Engine with the Compose plugin. Git from your package manager. |

Then start Docker Desktop, and leave it running. You can skip signing in.

- **On Windows,** it may ask to install WSL first. Let it, and restart if asked.
- **In a virtual machine,** Docker Desktop needs nested virtualization. See
  [If something goes wrong](#if-something-goes-wrong).

Docker Desktop needs a computer with at least 4 GB of memory. With everything below added,
8 GB is enough. Each part adds this much:

| Part | Memory while working | Disk space |
|---|---|---|
| Scribecue | Very little | 85 MB |
| [Piper](#natural-sounding-voices-piper) voices | About 350 MB | About 1 GB |
| [Kokoro](#more-lifelike-voices-kokoro) voices | About 1.2 GB | About 1.1 GB |
| [Whisper](#speech-to-text-whisper) speech to text | About 600 MB | About 1.6 GB |
| [ffmpeg](#the-full-mix-in-the-video-ffmpeg) | Very little | About 240 MB, and room for a copy of the video while it works |

## Install

Open a terminal: **Terminal** on a Mac or Linux, or **PowerShell** on Windows. Run these
one at a time.

1. Download Scribecue:

   ```bash
   git clone https://github.com/kyle95wm/Scribecue.git
   ```

2. Go into its folder:

   ```bash
   cd Scribecue
   ```

3. Optional: for natural-sounding voices, add [Piper](#natural-sounding-voices-piper) now
   by creating a file called `.env` in the folder. On a Mac or Linux:

   ```bash
   echo "COMPOSE_PROFILES=piper" > .env
   ```

   On Windows, in PowerShell:

   ```powershell
   Set-Content .env "COMPOSE_PROFILES=piper"
   ```

   Piper adds about 1 GB to the download. You can also add it later.

4. Build and start it. The first time takes a minute or two:

   ```bash
   docker compose up -d --build
   ```

5. Open <http://localhost:8484> in Chrome or Edge.

A short tour and setup show you around. You can run them again from the shortcuts
overlay (`?`) and **Settings → General**.

## Starting and stopping

Scribecue keeps running in the background, and starts again whenever Docker does, until
you stop it. In the `Scribecue` folder:

- To stop it: `docker compose down`
- To start it again: `docker compose up -d`

### Installing it as an app

Click **Install app** in the bottom right to give Scribecue its own window and icon.
Docker still needs to be running. If you change `SCRIBECUE_PORT`, install it again.

## Optional extras

Each of these runs in its own container, with no internet access once it's built, except Ollama.
Add as many as you like.

| To add | Put in `COMPOSE_PROFILES` |
| --- | --- |
| [Piper](#natural-sounding-voices-piper), natural-sounding voices | `piper` |
| [Kokoro](#more-lifelike-voices-kokoro), more lifelike voices | `kokoro` |
| [Whisper](#speech-to-text-whisper), speech to text | `whisper` |
| [ffmpeg](#the-full-mix-in-the-video-ffmpeg), more video and audio exports | `ffmpeg` |
| [Ollama](#ollama-in-docker), AI help on your own computer | `ollama` |

1. In the Scribecue folder, open the file called `.env`. If there isn't one, copy
   `.env.example`, which lists every setting. On a Mac or Linux:

   ```bash
   cp .env.example .env
   ```

   On Windows, in PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Find `COMPOSE_PROFILES`. Remove the `# ` before it, and list what you want, with commas
   between:

   ```
   COMPOSE_PROFILES=piper,whisper
   ```

3. Build and start it, then reload Scribecue:

   ```bash
   docker compose up -d --build
   ```

### Natural-sounding voices (Piper)

[Piper](https://github.com/OHF-Voice/piper1-gpl) can run in a second container next to the
editor. Its voices run on your computer, so your script never leaves it, and they work
offline. (The web version can download Piper voices into the browser instead; see
[Piper voices](VOICES.md#piper-voices).)

Until you add it, the text to speech settings ends with a short note about it:

![The Did you know? box about Piper at the bottom of the text to speech settings](../docs/screenshots/piper-tip.png)

To add it, put this in your [`.env` file](#optional-extras):

```
COMPOSE_PROFILES=piper
```

Then build and start both containers:

```bash
docker compose up -d --build
```

The first build downloads Piper and its voices, about 1 GB in all. After that, Piper has no
internet access, and only Scribecue's own server can reach it. Reload Scribecue, switch to
Write mode, and pick a voice from the **Piper** group at the top of the voice menu.

Four English voices are included: Lessac and Ryan (US), and Alba and Alan (UK). To choose
others, add a line like this to `.env`, with names from the
[Piper voice list](https://huggingface.co/rhasspy/piper-voices), then build again:

```
PIPER_VOICES=en_US-lessac-medium en_GB-jenny_dioco-medium
```

To stop using Piper, remove the `COMPOSE_PROFILES` line from `.env` and run
`docker compose down`, then `docker compose up -d`.

### More lifelike voices (Kokoro)

[Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) is a newer, free, open-source voice
model whose voices sound closer to a person reading than Piper's. Like Piper, it runs in
its own container, so your script stays on your computer and it works offline. It has 41
voices in US and UK English, Spanish, French, Hindi, Italian and Brazilian Portuguese.

The web version has Kokoro too, but only on computers with a fast enough graphics chip.
See [Kokoro voices](VOICES.md#kokoro-in-the-web-version).

Add `kokoro` to the profiles in `.env`, for example:

```
COMPOSE_PROFILES=piper,kokoro
```

Then build and start it:

```bash
docker compose up -d --build
```

The first build downloads Kokoro and its voices, about 1.1 GB in all. After that, it has
no internet access, and only Scribecue's own server can reach it. Reload Scribecue and
pick a voice from the **Kokoro** group in the voice menu. Lengths are exact, and you can
export a description track, as with Piper.

- **It takes longer than Piper:** a second or two for a line on a recent computer. Blocks are
  read ahead in the background, so you mostly won't notice. Fitting every block's speed does
  take longer.
- **It reads between half and twice its normal speed.** Speeds outside that are greyed out in the
  block's speed menu.

For a smaller, quicker model that sounds a little rougher, add this line to `.env`, then
build again:

```
KOKORO_MODEL=kokoro-v1.0.int8.onnx
```

Both can run at once. Scribecue only uses the one whose voice is chosen.

### Speech to text (Whisper)

[Speech to text](TRANSCRIBING.md#speech-to-text-with-whisper) types each line you mark
with `H`, using [Whisper](https://github.com/SYSTRAN/faster-whisper) in a container next to
the editor. Like Piper, it has no internet access once it's built, and only Scribecue's
own server can reach it. Add `whisper` to the profiles in `.env`, for example:

```
COMPOSE_PROFILES=piper,whisper
```

Then build and start it:

```bash
docker compose up -d --build
```

The first build downloads Whisper and its model, about 1.6 GB in all. Reload Scribecue,
switch to Transcribe mode, click **STT** under the video, and tick **Fill in blocks as I
mark them**. A line takes about a second on a recent computer.

It uses the `small.en` model, which is accurate for English and quick on a processor. To
use another, add a line like this to `.env`, then build again:

```
WHISPER_MODEL=medium.en
```

`tiny.en` and `base.en` are faster and less accurate; `medium.en` is more accurate and
several times slower. Models without `.en`, such as `small` or `large-v3`, understand other
languages too.

### The full mix in the video (ffmpeg)

With [ffmpeg](https://ffmpeg.org), the [full mix](WRITING.md#exporting-the-full-mix) can
also be saved as AAC, AC-3 or E-AC-3. Putting it in the video works without ffmpeg, but
with it, the video keeps its subtitle tracks. Like Piper, ffmpeg runs in its own container
with no internet access.

Add `ffmpeg` to the profiles in `.env`, for example:

```
COMPOSE_PROFILES=piper,ffmpeg
```

Then build and start it:

```bash
docker compose up -d --build
```

Reload Scribecue, and the new choices appear in **Export → Full mix**. The container takes
about 240 MB.

ffmpeg also makes a [video with subtitles](GETTING-STARTED.md#exporting): the script and the
timecode burnt into a copy of the video. If ffmpeg was set up before this came in, run
`docker compose up -d --build` again first, for the fonts it needs. Do the same if it says
it needs updating.

It also makes the [video for a reviewer without Scribecue](QC.md#notes-in-a-spreadsheet), with
the readings and the timecode in it. Chrome and Edge can make that one without ffmpeg.

ffmpeg also makes [copies a browser can play](GETTING-STARTED.md#if-a-video-wont-play),
for browsers without H.264 or AAC. When only the sound won't play, it changes just the
sound, which takes seconds. Otherwise it makes a 720p WebM, which takes about five minutes for
an hour of 1080p video on a recent computer, and longer on an older one.

While it works, Docker needs room for a copy of the video and the finished file. Both are
deleted as soon as the file is saved, or five minutes after Scribecue is closed mid-way.

### Ollama in Docker

[AI help](AI.md) can use Ollama, which runs AI models on your own computer. It's for
programmes you mustn't send to an online provider, or for working offline.

Usually you'd install the [Ollama app](https://ollama.com). To keep it inside Docker instead,
add `ollama` to the profiles in `.env`, for example:

```
COMPOSE_PROFILES=piper,ollama
```

Then start it and download a model that can see images. This one is about 3 GB;
[AI.md](AI.md#ollama-models-by-computer) suggests bigger ones for more powerful computers:

```bash
docker compose up -d
```

```bash
docker compose exec ollama ollama pull gemma3:4b
```

In AI help's **Settings**, choose **Ollama** and click **Load models**. The models are kept
in a Docker volume, so they survive rebuilds. The container uses port 11434 on your own
computer, the same as the Ollama app, so quit the app if you have it: only one can run.

How fast it is depends on your computer:

- **Mac:** Docker can't use the Mac's graphics chip, so replies take much longer than with
  the Ollama app (about 25 seconds for a draft on an M-series Mac, against a few seconds).
  On a Mac, the app is the better choice.
- **Windows or Linux with an NVIDIA graphics card:** fast. Let the container use the card
  by adding `COMPOSE_FILE=docker-compose.yml:ollama-gpu.yml` to `.env` (on Windows, use
  `;` instead of `:`). On Linux this needs the
  [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html);
  Docker Desktop on Windows has it built in.
- **Other computers:** it works on the processor alone, but slowly. Use a small model.

To remove the models later, run `docker compose down`, then
`docker volume rm sub-editor_ollama-models` (the name starts with your Scribecue folder's
name; `docker volume ls` lists it).

## On another computer

Scribecue can run on another computer on your network, or on a server online, and be
opened from your own. Install it there as [above](#install). It then needs two more things:

- **An HTTPS address.** Scribecue doesn't start on a plain `http://` address other than
  `localhost`, as Chrome keeps much of what it uses for secure pages.
- **A way to keep strangers out.** Scribecue has no sign-in, so anyone who reaches it can
  use your voices, Whisper and ffmpeg.

Leave Scribecue on `localhost` on that computer, and put one of these in front of it:

| Where it runs | Use | Who can reach it |
|---|---|---|
| Your home or office network | [Tailscale](https://tailscale.com) | Computers signed in to your Tailscale network |
| A server online | [Caddy](https://caddyserver.com) | Anyone with the password |

### With Tailscale

Install Tailscale on that computer and on each computer that will open Scribecue. Turn on
HTTPS certificates in Tailscale's admin console, under **DNS**. Then, on the computer
running Scribecue:

```bash
tailscale serve --bg 8484
```

It prints an address such as `https://studio.your-network.ts.net`. Open that in Chrome or
Edge.

### With Caddy

You need a domain name pointing at the server. Install Caddy, then make a password hash:

```bash
caddy hash-password
```

Put this in Caddy's settings file, the `Caddyfile`, with your domain, a user name and the
hash:

```
scribecue.example.com {
    basic_auth {
        writer <the hash>
    }
    reverse_proxy 127.0.0.1:8484
}
```

Restart Caddy. It gets the HTTPS certificate by itself.

### What changes

- **Videos and projects stay on each person's computer.** The other computer only sends
  the app and does the work for voices, Whisper and ffmpeg.
- **Putting the mix into the video with ffmpeg uploads the whole video** to that
  computer, and downloads the result. Online, that can take a while.
- **Kokoro and Whisper need a fast processor.** A small online server makes them slow. The
  memory table under [What you need](#what-you-need) still applies.
- **Ollama has to run on the computer you open Scribecue on**, not the other one. Allow the
  new address in `OLLAMA_ORIGINS`, as [AI.md](AI.md#ollama-on-your-own-computer) shows for
  the web version.
- **API keys stay in each person's browser**, and go straight to their provider. Whoever
  runs that computer could still change Scribecue to take them, so only add keys to a copy
  you trust.
- **Give Scribecue its own domain or subdomain.** Other sites at the same address can read
  what the browser keeps for it, keys included.

## Moving your work

Each address keeps its own work in the browser. The web version, `http://localhost:8484/`
and another port or computer don't see each other's. To move, take your work across in
files.

**Settings can follow you instead.** Connect Google Drive in each copy, under
**Settings → Google Drive**, and they stay the same everywhere. See
[Syncing settings](#syncing-settings). Then skip the settings steps below.

**In the copy you're leaving:**

1. **Save each project:** **File → Save**, or **File → Save to Google Drive** to open it
   anywhere. Blocks you haven't saved stay behind.
2. **Back up your settings:** **Settings → Storage → Export settings…**. Turn on
   **Include API keys** to take your Google, Amazon Polly, AI, TMDB and OpenSubtitles keys too.
3. **Recordings:** **Export → Session package**, or copy the takes folder. Takes
   [in Google Drive](RECORDING.md#takes-in-google-drive) are there already. See
   [Moving to another computer](RECORDING.md#moving-to-another-computer).
4. **Projects you share:** connect Google Drive, or make a
   [recovery link](SHARING.md#recovery-link). Otherwise only this browser can change the links.

**In the new copy:**

1. **Settings → Storage → Import settings…**, and choose the file.
2. Open each project. On another computer, copy the videos across first, unless they're
   [in Google Drive](GETTING-STARTED.md#the-video-in-google-drive).
3. Open each session package, and choose a folder for its takes.
4. Open each shared project's link once. With Google Drive, they're already there.

**Stats stay behind.** Each browser keeps its own, under **Settings → Stats**.

**Check the voices.** A project keeps its voice choices, not the voices.

| Moving to | Do this |
|---|---|
| The web version | Download the Piper or Kokoro voices you use again. Kokoro needs a fast enough graphics chip: see [Kokoro voices](VOICES.md#kokoro-in-the-web-version). |
| Docker | Turn on Piper or Kokoro if you used them. |

Another voice can take a different time to read, so timings may change. Waveforms are
made again.

### Syncing settings

Connect Google Drive to keep your settings the same in every browser you use. They're kept
in a hidden Scribecue folder in your Drive. Scribecue can't see your other files.

1. Open **Settings → Google Drive**, and click **Connect Google Drive…**.
2. Choose your Google account, and allow Scribecue.
3. Do the same in each browser or copy of Scribecue you use.

- **The first time,** a browser takes the settings already in Drive. Settings Drive doesn't
  have yet are added from it.
- **Changes sync by themselves,** within about 15 seconds.
- **A change from another browser** is used when Scribecue opens again. Click **Reload now**
  to use it straight away.
- **Each browser keeps its own** mode and list width.
- **API keys** only sync with **Sync API keys** on. Turning it off, in any browser, takes
  them out of Drive.
- **Shared projects** sync too, yours and ones you joined. They're in **File → Shared
  projects** in every browser, and you can change your links from any of them.
- **Your Google account** then opens your shared projects. Keep it safe, as you would a
  recovery link.
- **Projects** can live in Google Drive too: **File → Save to Google Drive**. See
  [Saving](GETTING-STARTED.md#saving).
- **Videos** only go to Drive if you [add them](GETTING-STARTED.md#the-video-in-google-drive).
- **Takes** of your own script go to Drive only if you
  [turn it on](RECORDING.md#takes-in-google-drive). Move other recordings as above.

It works in the web version, and in Docker at `http://localhost:8484/` and
`http://localhost:9484/`. At another address, Google refuses to connect.

## Updating

The first time you open Scribecue, its setup asks whether it may check GitHub for updates.

- **Check once a day:** GitHub sees the request and your IP address, like any website
  visit. Nothing about your files or text blocks is sent.
- **Don't check:** Scribecue never contacts anything outside your computer.

When a new version is out, a message at the top of the window shows the update steps.
**Later** hides it until next time, and **Skip this version** until a newer one. You can
see the steps or check again any time in **Settings → General**.

To update, run these in the `Scribecue` folder, then reload the page:

```bash
git pull
```

```bash
docker compose up -d --build
```

If you downloaded a zip instead, download the
[latest release](https://github.com/kyle95wm/Scribecue/releases/latest), replace the old
folder with it, and run `docker compose up -d --build` inside it. If you have a `.env` file,
copy it into the new folder first.

Your text blocks and settings are kept, as long as you open Scribecue at the same address
and port as before.

### Trying the next version

New features land on the `dev` branch first, before a release. You can run it to try them
early. It's for testing, so expect some things to be unfinished or broken.

`dev` runs beside the release, at its own address. The release stays at
<http://localhost:8484/>, with your work as it was.

To start it, run these in the `Scribecue` folder:

```bash
git switch dev
```

```bash
git pull
```

```bash
scripts/docker-up.sh
```

Then open <http://localhost:9484/>. The footer shows "· dev" after the version.

- **It starts empty.** Each address keeps its own work. To bring your settings, connect
  Google Drive in both, or use **Settings → Storage → Export settings…** in the release,
  then **Import settings…** in `dev`. To try a project, save it in the release and open the file in `dev`.
- **Keep your work in the release.** Projects saved in `dev` may not open in a release.
- **Voices, speech to text and ffmpeg** come from the release, so start the release first.
- **To get the latest:** run `git pull`, then `scripts/docker-up.sh`. Scribecue doesn't tell
  you about changes on `dev`, only about releases.
- **To update the release** while on `dev`, run `scripts/docker-up.sh main`. Running
  `docker compose up -d --build` here would put `dev` at the release's address.
- **What's new** and the guides only describe changes once they're released.
- **Reporting a problem:** include the report from **Settings → Diagnostics**. It says the
  copy is from `dev`.
- **Another port:** add `SCRIBECUE_DEV_PORT=9500` to `.env`, then run `scripts/docker-up.sh`.

To stop trying `dev`, run `scripts/docker-up.sh stop`, then `git switch main`.

**Optional:** to remove what it left too, such as its image, run this instead of `stop`:

```bash
scripts/docker-up.sh clean
```

The release isn't touched. Most of the image is shared with the release, so this frees
little. Clearing Docker's unused build cache frees more, often a few hundred MB:

```bash
docker builder prune -f
```

This clears the cache for everything you build with Docker, not only Scribecue. Starting
`dev` again builds its image again.

### If you used the takes container

Scribecue no longer has a takes container. Takes are kept in a folder you choose: see
[Where takes are kept](RECORDING.md#where-takes-are-kept).

**Before updating:** open each recording whose takes were in the container, in Record
mode. Choose a folder when asked, and its takes move there. Then update as usual.

**Already updated?** Your takes are still on disk, in a Docker volume. Updating doesn't
delete it. To move them, go back to 0.100.1 for a moment:

1. In the `Scribecue` folder, run `git checkout v0.100.1`. With a zip, unzip
   [0.100.1](https://github.com/kyle95wm/Scribecue/releases/tag/v0.100.1) into a folder
   with the same name as before. Docker finds the takes by the folder's name.
2. Check that `COMPOSE_PROFILES` in `.env` still includes `takes`.
3. Run `docker compose up -d --build`.
4. Reload the page until the version in the header says 0.100.1.
5. Open each recording in Record mode and choose a folder. Its takes move there.
6. Run `git checkout main`, or put the newer folder back. Then update as usual.

**After moving your takes:** take `takes` out of `COMPOSE_PROFILES` in `.env`. Then run
`docker compose up -d --build --remove-orphans` to remove the old container.

## If something goes wrong

- **"Cannot connect to the Docker daemon"** or a similar error: Docker Desktop isn't
  running. Start it, wait until it says it's running, and try again.
- **"'docker' is not recognized"** or **"'git' is not recognized"** on Windows: open a new
  PowerShell window. One opened before installing doesn't see them. If that doesn't help,
  sign out of Windows and back in.
- **"Nested virtualization is not available":** Windows is running in a virtual machine
  that doesn't pass virtualization through, so Docker Desktop can't start. Turn on nested
  virtualization in the virtual machine's settings, if it has one. Otherwise, use the
  [web version](https://scribecue.kyleadvoice.ca/), or run Scribecue [on another computer](#on-another-computer).
- **"port is already allocated":** something else is using port 8484. Add a line such as
  `SCRIBECUE_PORT=9000` to the `.env` file (create it if it isn't there), run
  `docker compose up -d --build` again, and open <http://localhost:9000> instead.
- **The page doesn't load straight away:** wait a few seconds after starting it, then
  reload.
- **"Piper isn't answering":** the Piper container isn't running. Check that `.env` has
  `COMPOSE_PROFILES=piper`, then run `docker compose up -d --build`.
- **"Kokoro isn't answering":** the Kokoro container isn't running. Check that
  `COMPOSE_PROFILES` in `.env` includes `kokoro`, then run `docker compose up -d --build`.
- **"The Whisper container isn't running":** check that `COMPOSE_PROFILES` in `.env`
  includes `whisper`, then run `docker compose up -d --build`.
- **No AAC or AC-3 choices for the full mix:** check that
  `COMPOSE_PROFILES` in `.env` includes `ffmpeg`, then run `docker compose up -d --build`
  and reload.
- **"Docker has too little disk space":** free some space in Docker Desktop's settings
  (**Resources**), or delete images you no longer use with `docker image prune`.

## Development

The app is plain HTML, CSS and JavaScript with no build step.

### Running it without Docker

```bash
scripts/serve.py
```

It serves the app at <http://localhost:8484/>, or on another port such as `scripts/serve.py 8492`.
It tells the browser not to keep files, so a reload always runs your latest changes.

Served like this, the guides don't open inside Scribecue (links to them go to GitHub), since
they're copied next to the app only when the web version and the Docker image are built.

To try a branch in Docker, run `scripts/docker-up.sh` on it. It runs beside the release at
<http://localhost:9484/>, with the branch after the version in the footer, as in
[Trying the next version](#trying-the-next-version).

### Checks

Run these before committing, pushing or opening a pull request:

```bash
scripts/check.sh
```

- It checks the JavaScript, runs the tests in `tests/`, and builds and tries the Docker image.
- It needs Chrome or Chromium. Set `CHROME` to its path if it isn't found.
- Without Docker, use `scripts/check.sh --no-docker`.
- The same checks run on GitHub for every push and pull request.

After changing a guide's headings, run `node scripts/guide-contents.mjs`. It updates the
guide's Contents list, which the tests check.

### Trying a slower computer

Run Linux Chromium with less CPU:

```bash
scripts/slow-chromium.sh 0.5
```

The number is how many CPU cores it may use. It measures playback, jumps and how quickly the
Diagnostics section opens, in a two-hour film or in a video you name after the number. It
needs Docker. Add `--help` to see every option.

To go through the whole app, with a two-hour film and 1,500 blocks:

```bash
scripts/slow-chromium.sh tour
```

It slows the page 6×, then shows how long each step takes, any freezes, and how much memory
is used. It takes about 15 minutes. Don't change the app while it runs, as it reads the files
as it goes.

To limit the whole browser instead, give it cores and no slowdown: `scripts/slow-chromium.sh
tour 0.5 1500 1`. Using both together makes delays look worse than they are.

To try it by hand, with your own projects and videos:

```bash
scripts/slow-chromium.sh desktop 0.5 ~/Movies
```

Then open <http://localhost:6080/vnc.html?autoconnect=1&resize=scale>. Your folder is
**files** in Chromium's file window, and it can save there. There's no sound. Stop it with
`docker stop scribecue-slow-desktop`.

To start again with a clean Chromium:

```bash
scripts/slow-chromium.sh reset
```

This clears everything Chromium keeps, including unsaved blocks and takes. Files in your
folder stay. Add `all` to remove the image and the test film too.

### Releasing

1. Write the release's notes at the top of [app/changelog.json](../app/changelog.json). The
   app shows them in its **What's new** window after an update, so write them for the
   people using it. The tests check the current version has some.
2. Change `VERSION` in [app/js/update.js](../app/js/update.js) and in
   [app/sw.js](../app/sw.js) to the new number, for example `0.2.0`. The tests check they
   match.
3. Run `scripts/check.sh`, then commit as "Release 0.2.0" and push. That commit message is
   what publishes the web version.
4. Publish a GitHub release with the same notes:

   ```bash
   gh release create v0.2.0 --target main --title "Scribecue 0.2.0" --notes-file <(node scripts/release-notes.mjs 0.2.0)
   ```

### Screenshots and voice samples

To retake the README screenshots after a visible change, run `scripts/screenshots.sh`. It
needs ffmpeg, Node, Python 3 and Google Chrome (set `CHROME` to its path if it isn't in
the usual Mac location), and uses a generated test video, not real programme material.

To remake the voice samples in the voices guide, such as after changing the voices, run
`scripts/voice-samples.sh` while Scribecue is running with Piper and Kokoro.

### Claude Code and Codex skills

Three skills come with this folder. Claude Code and Codex use them on their own when you
ask in this folder.

| Skill | What to ask |
| --- | --- |
| `scribecue-help` | Questions about Scribecue, such as how to do something or what a setting does. It answers from the guides and the code. |
| `scribecue-diagnostics` | Paste a report from **Settings → Diagnostics**, or ask it to check the Scribecue on this computer. It explains each row, lists likely causes and can draft an issue. |
| `scribecue-notes` | Ask for notes for AI help, for every project or for one. It asks a few questions and gives you text to paste in. |

To use them in any folder, copy them to your own skills folder.

For Claude Code:

```bash
for s in scribecue-help scribecue-diagnostics scribecue-notes; do mkdir -p ~/.claude/skills/$s && curl -fsSL -o ~/.claude/skills/$s/SKILL.md https://raw.githubusercontent.com/kyle95wm/Scribecue/main/.claude/skills/$s/SKILL.md; done
```

For Codex:

```bash
for s in scribecue-help scribecue-diagnostics scribecue-notes; do mkdir -p ~/.agents/skills/$s && curl -fsSL -o ~/.agents/skills/$s/SKILL.md https://raw.githubusercontent.com/kyle95wm/Scribecue/main/.claude/skills/$s/SKILL.md; done
```

Start a new session afterwards. Run the command again to update them.

- Outside this folder, `scribecue-help` keeps its own copy of Scribecue in
  `~/.cache/scribecue-help`, so it needs git.
- On this computer, `scribecue-diagnostics` can also read the Docker logs. In a browser it
  can drive, it reads the report straight from the page.
- A copy of `scribecue-diagnostics` can read reports and draft issues. It can't check the
  changelog, trace errors or reproduce problems, because those need this folder.

### Running your own copy

Only want your own relay? Set it in `.env`, as
[Running your own relay](SHARING.md#running-your-own-relay) says. You don't need a fork.

To publish a fork under your own name and addresses:

1. Set your addresses in [app/js/config.js](../app/js/config.js):

   | Setting | What it is |
   |---|---|
   | `REPO` | Your GitHub repository, as `owner/name`. Update checks and guide links use it. |
   | `WEB_APP` | Your web version's address. |
   | `RELAY` | Your sharing relay's address. |
   | `GOOGLE_CLIENT_ID` | Your Google Cloud project's client, for Google Drive sync. Leave it empty to turn sync off. |
   | `GOOGLE_API_KEY` | A browser key of the same project, for downloading videos sent with shared projects. Leave it empty to turn that off. |

2. Run `scripts/check.sh`. Its tests list every other file that must match, such as the
   security policy, the relay's settings and the guides.
3. Turn on GitHub Pages for your repository, with your own domain if you have one.
4. Deploy your relay to your own Cloudflare account, as [relay/README.md](../relay/README.md) says.
5. For Google Drive sync, set up a Google Cloud project, as
   [relay/README.md](../relay/README.md#google-drive-sync) says.

Until you do, your copy checks for this project's updates and shares through its relay.
