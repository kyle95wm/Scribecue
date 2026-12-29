# Sharing a project

Share a project to work on it with others at the same time. Writers, reviewers and
commenters each get their own link, and everyone sees changes within a second.

## Contents

- [Sharing a project](#sharing-a-project)
- [Kinds of link](#kinds-of-link)
- [Opening a shared project](#opening-a-shared-project)
- [Coming back to a shared project](#coming-back-to-a-shared-project)
- [Working together](#working-together)
- [What's shared](#whats-shared)
- [Voices](#voices)
- [The video](#the-video)
- [Recovery link](#recovery-link)
- [Stopping and leaving](#stopping-and-leaving)
- [Privacy](#privacy)
- [How it works](#how-it-works)
- [Running your own relay](#running-your-own-relay)
  - [If you set up your relay before `.env`](#if-you-set-up-your-relay-before-env)
- [Limits](#limits)
- [Problems](#problems)

## Sharing a project

1. Open the project, in any mode but Record.
2. Click **Share** in the header.
3. Add your name, if you haven't yet. Others see it.
4. Choose a kind of link, and type a password of at least 6 characters.
5. To have the link stop working by itself, type a number of days in **Expires after**.
   Leave it empty for a link that works until you turn it off.
6. Click **Make link**.
7. Click **Copy** and send the link.
8. Send the password separately, such as by text message.

Make one link for each kind of access you need. The header then says **Shared**.

![Share this project: a password and expiry for each kind of link, Can edit, Can review and Can comment](../docs/screenshots/share.png)

Links made in Docker, at `localhost`, open the web version,
<https://scribecue.kyleadvoice.ca/>, so anyone can use them. You stay the owner in Docker. With
[your own relay](#running-your-own-relay), they open your address instead.

## Kinds of link

| Link | What they can do | Mode |
|---|---|---|
| Can edit | Change blocks and comments | Write |
| Can review | Suggest block changes, and comment | QC |
| Can comment | Add and answer comments only | QC |

A reviewer's changes wait in **Pending review**, for you or an editor to accept. Their
comments reach everyone at once.

## Opening a shared project

1. Open the link.
2. Type the password you were sent, and your name.
3. Click **Open**.
4. If the owner sent the video, click **Download the video** in the video area. Otherwise,
   open your own copy.

**Sent a different kind of link?** Open it and type its password. It replaces your old
link, and what you can do changes to match. You don't need to leave first.

There's no **Save** or **Export**. Your changes reach the project as you make them. Only
the owner saves and exports it.

## Coming back to a shared project

Click **File**, then **Shared projects…**, then click the project. It opens without its link
or password.

- **The list** has the shared projects in this browser, last opened first. Yours say
  **Yours**.
- **The button shows** once this browser has a shared project.
- **A project no longer shared with you** says so, and is removed from this browser. This
  happens when your link is turned off, replaced or expires, or the owner stops sharing.
- **Projects you've left** aren't listed.
- **Each browser has its own list.** On another computer, open the link once, or connect
  Google Drive in both: see [Syncing settings](INSTALL.md#syncing-settings).
- **"Untitled shared project"** shows until you and its owner have each opened it again.

Opening the link again works too.

## Working together

- **Who's here:** initials beside the **Shared** tag show who has the project open. They
  also show on the block each person has selected.
- **Who's editing:** an open block says "Sam is editing" or "Sam has it open".
- **Typing:** others see a block once you've finished it: Enter, Esc, ↑ ↓ to another
  block, or a click elsewhere. They don't see each letter.
- **Two people in one block:** both changes are kept.
- **Who changed it:** an open block shows who changed it last.
- **Undo:** takes back only your own changes.
- **Offline:** keep working. Your changes are kept and sent when you're back online.
- **A block deleted while you changed it:** your version waits in **Pending review**, on
  your computer only. Accept it to bring the block back for everyone.

## What's shared

| Shared | Stays on each computer |
|---|---|
| Blocks: text, times, speeds, levels and notes | The video, unless the owner [sends it](#the-video) |
| Comments | Readings, which each computer makes |
| Suggested changes, in Pending review | Pickups and narration recordings |
| How it's read: voice, base speed, sounds-like words, and whether notes are read | Your other settings |

## Voices

The project reads as the owner has it: their voices, base speed, sounds-like words, and
whether notes in [square brackets] are read.

- **The owner** changes these in Settings, and blocks' own voices, as usual.
- **Everyone else** reads with them. Their Settings show them, but can't change them.
- **In QC,** blocks are read this way too, as in Write.
- **A voice someone doesn't have** falls back to another one, and Settings says what's
  needed.

**Google voices:** others need a Google key to hear them. You can share a separate one,
so they don't need their own:

1. In Google Cloud, make a separate key for this project, limited to Text-to-Speech. See
   [Google voices](GOOGLE-VOICES.md).
2. In **Share**, under **Google voices**, click **Let others use a separate Google key**.
3. Paste the key and click **Share key**.

Their readings count against that key's allowance. Anyone with a link can read it, so
delete it in Google Cloud when you're done. Click the button again to take it out.

**Amazon Polly voices:** each person needs their own AWS key. See
[Amazon Polly voices](POLLY-VOICES.md).

## The video

The owner can send the video with the project, so others don't need their own copy.

1. Connect Google Drive, in **Settings → Google Drive**.
2. Open the video. Skip this if it's in your Drive with the project already.
3. In **Share**, under **Video**, click **Send the video**.

Its progress shows at the top of the window.

- **In your Drive already?** If you added it with
  [Video in Google Drive](GETTING-STARTED.md#the-video-in-google-drive), that copy is used.
  Nothing is uploaded.
- **It's encrypted on your computer first.** It's kept in the Scribecue folder of your
  Google Drive. Only people with a link can watch it.
- **Others download it once,** with **Download the video** in the video area. It stays in
  their browser and opens with the project from then on.
- **On another computer,** or if your browser can't reopen your own file, you get
  **Download the video** too.
- **A download that stops** carries on from where it got to.
- **Changed the video?** Open the new one, then click **Send this video instead**. Others
  are told.
- **To take it out,** click **Video sent**. It's deleted from your Drive. Stopping sharing does
  the same.
- **A copy you added with the project** isn't deleted then. It stays in your Drive, for you only.
- **It uses your Drive space,** about as much as the video. Scribecue checks there's room
  before sending. A smaller copy, such as 720p, saves space and downloading time.
- **Narrators** get the video through a recording file instead. See
  [Sending through Google Drive](RECORDING.md#sending-through-google-drive).

## Recovery link

Only the browser you shared from can change the links. If its data is lost, nobody can. A
recovery link lets you take the project back, here or on another computer.

With Google Drive connected, your shared projects are kept there too. Any browser connected
to the same Google account can change the links. A recovery link still works without Google.

To make one:

1. Click **Share**.
2. Under **Recovery link**, type a password of at least 10 characters.
3. Click **Make recovery link**, then **Copy**.
4. Keep the link and the password somewhere safe, apart from each other, such as a password
   manager.

To use it, open the link. Scribecue asks you to **Take back this project**. Type its
password and click **Take back project**. The project opens with you as its owner, with all
its links.

A recovery link made in Docker opens the web version. To open it in Docker instead, change
the start of the link, before the `#`, to your Docker address, such as `http://localhost:8484/`.

- **Anyone with the link and its password** can change the links and read the project.
  Never send it to others.
- **The browser you shared from keeps working.** Links made or turned off in either one
  show in both, even when one was offline at the time.
- **To replace it,** click **Turn off**, then make a new one. Changing it doesn't stop
  someone who has already used the old one.

## Stopping and leaving

| To | Click | What happens |
|---|---|---|
| Stop one link | **Turn off**, in Share | It stops working. The project closes for people using it, and nothing of it stays on their computer |
| Let a link expire | Set **Expires after** when making it | It stops working then, as if turned off. Its row in Share says when |
| Replace a link | **Turn off**, then **Make link** | Only people with the new link and password can open it |
| Stop sharing | **Stop sharing**, in Share | Every link stops working, and the sharing service's copy is deleted, with any video you sent. The project closes for everyone else. Your copy stays |
| Leave someone's project | **Leave**, in Share | The project and its video are removed from this browser. To keep them as your own, click **Keep a copy here** first |
| Work on something else | **File, Close**, or open another project | The shared project stays in this browser. Open it again from **File, Shared projects…**. Changes not sent yet go then |

**Your saved project file** is a copy of the shared project as it was when you saved. It never
replaces others' changes.

- Opening it in a browser that has the shared project? Choose the shared project as it is now,
  or the file on its own, not shared.
- A QC package of it always opens on its own.

## Privacy

- **The sharing service can't read your project.** It's encrypted on your computer before
  it's sent, and only links and their passwords can open it.
- **The password never leaves your computer.** Neither does the part of the link after
  `#`.
- **Anyone with a link and its password can open the project.** Send passwords
  separately, and turn off links you no longer need.
- **The sharing service sees** when people connect, how big the changes are, and what
  kind of link each person has. It never sees text, names or titles.
- **A project nobody opens for 180 days** is deleted from the sharing service. Your
  copies stay.
- **A video you send** is encrypted before it leaves your computer. Google keeps it, but
  can't watch it. Someone whose link is turned off may still have a copy they downloaded.

## How it works

- **The relay** is a small service that passes changes between everyone in a project, and
  keeps them for whoever opens it next. Scribecue's runs on Cloudflare at
  `wss://share.kyleadvoice.ca`.
- **Each change is signed** by the link that made it. The relay and every browser check
  that a link only changes what it's allowed to.
- **Changes merge.** Two people can change the project at once, even offline, and every
  copy ends up the same.
- **Turning a link off** also changes the project's key, so that link can't read anything
  new.

## Running your own relay

Most people don't need their own relay. Run one to keep projects on your own Cloudflare
account. Everyone working on a project must use the same relay.

You need:

- A Cloudflare account, with a domain on it. The free plan is enough.
- Node.js.
- Your own copy of Scribecue, [run yourself](INSTALL.md). The web version only connects to
  Scribecue's relay.

To set it up:

1. In the `Scribecue` folder, open `.env`. If there isn't one, copy
   [`.env.example`](INSTALL.md#optional-extras) to make it.
2. Add these lines, with your own addresses:

   ```
   SCRIBECUE_RELAY=wss://share.example.com
   SCRIBECUE_WEB_APP=https://scribecue.example.com/
   ```

3. In `relay/`, run `npm install`, then `npx wrangler login`, then `npm run deploy`.
4. Open `https://share.example.com/`. It should say "Scribecue relay".
5. Back in the `Scribecue` folder, run `docker compose up -d --build`, then reload the page.

| Setting | What it is |
|---|---|
| `SCRIBECUE_RELAY` | The relay's address. Without it, Scribecue uses its usual relay. |
| `SCRIBECUE_WEB_APP` | Where people open your Scribecue. Links made at `localhost` open it. Leave it out if you only use `localhost`. |
| `SCRIBECUE_ORIGINS` | Any other addresses it's opened from, with commas between. |

- Git doesn't track `.env`, so `git pull` leaves your settings alone.
- Projects already shared stay on the relay they were shared through. Share them again to
  move them.
- Google Drive is off with your own relay, until you
  [set it up](../relay/README.md#google-drive-sync).

**To try it on one computer,** run `npm run dev` in `relay/` instead of deploying, and open
the browser's console on the Scribecue page. Run
`localStorage.setItem('scribecue.relay', 'ws://127.0.0.1:8787')`, then reload.

**Updating:** after `git pull`, run `npm install` and `npm run deploy` again in `relay/`, then
rebuild Scribecue. If Scribecue and the relay don't match, the header says **Update needed**,
and nothing is lost.

### If you set up your relay before `.env`

Earlier versions had you edit Scribecue's own files. Move your addresses to `.env` once, and
updates won't touch them again. Your relay and its shared projects stay as they are.

1. In the `Scribecue` folder, run `git stash`. It puts your edits aside, so the update can
   come in.
2. Run `git pull`.
3. Add your addresses to `.env`, as in step 2 [above](#running-your-own-relay). Use the same
   relay address as before. To see your old edits, run `git stash show -p`.
4. If you set up Google Drive, add your client id and API key to `.env` too, as
   [relay/README.md](../relay/README.md#google-drive-sync) says. The secrets stay on
   Cloudflare.
5. In `relay/`, run `npm install`, then `npm run deploy`.
6. Back in the `Scribecue` folder, run `docker compose up -d --build`, then reload the page.
7. In each browser where you set the relay in the console, run
   `localStorage.removeItem('scribecue.relay')` there, then reload.

Once sharing works, `git stash drop` deletes the old edits. Keep them if they had other changes
of yours. If you publish your own fork with its addresses in `config.js`, you don't need to
do any of this.

## Limits

| What | Limit |
|---|---|
| One project | 64 MB |
| New shared projects | 10 an hour, from one internet address |
| A link's expiry | 1 to 365 days |
| Kept without being opened | 180 days |

## Problems

| You see | What to do |
|---|---|
| **Connecting** or **Offline** in the header | Check you're online. Your changes are kept, and sent once it connects |
| **Update needed** | Update Scribecue and open the project again. Your changes are kept |
| "That password doesn't open this link" | Check the password with the person who sent it |
| "That isn't this recovery link's password" | Use the password you chose when making the recovery link |
| "This link has been turned off" | Ask for a new link |
| "This link has expired" | Ask for a new link |
| "No longer shared with you" in **Shared projects** | Ask the owner for a new link |
| "This link is incomplete" | Copy all of the link and try again |
| "The video is no longer in the owner's Google Drive" | Ask the owner to send it again |
| "There isn't room in your Google Drive" | Free up space in Drive, or send a smaller copy of the video, then click **Send the video** again |
| "There isn't room for the video in this browser" | Free up disk space, then click **Download the video** again |
| No **Video** in **Share** | This copy of Scribecue isn't set up to send videos. Each person opens their own copy |
| "…full on the sharing service" or "…too big for the sharing service" | Your changes stay on this computer but don't reach the others. Start a new shared project from a saved copy |

See also [Troubleshooting](TROUBLESHOOTING.md).
