# Scribecue relay

The relay passes changes between people working on a shared project, and keeps them for
whoever opens it next. It's a Cloudflare Worker with one Durable Object per project.

It can't read projects. Changes arrive encrypted, and signed by the share link that made
them. It checks signatures so a link can only write what its role allows.

It runs at `wss://share.kyleadvoice.ca`. See `docs/development/collaboration.md`.

## Run it locally

```sh
cd relay
npm install
npm run dev
```

It listens on `ws://127.0.0.1:8787`. Then, from the repository:

```sh
node scripts/relay-smoke.mjs
```

The app uses the live relay unless `scribecue.relay` in the browser's storage says otherwise.

The rules are in `src/room.js`, tested by `tests/relay.test.mjs` without Cloudflare.

## Deploy

1. `npx wrangler login`, with the Cloudflare account that has `kyleadvoice.ca`.
2. `npm run deploy`. The address is in `routes` in `wrangler.toml`.

To run your own, set `SCRIBECUE_RELAY` in the `.env` file in the main folder, as
[Running your own relay](../Guides/SHARING.md#running-your-own-relay) says. `npm run deploy`
then uses your address instead, and nothing git tracks changes. `npm run deploy -- --dry-run`
checks it without deploying.

Durable Objects with SQLite storage are on Cloudflare's free plan.

## Google Drive sync

The relay also signs browsers in to Google Drive, for syncing settings (`src/google.js`). It
swaps Google's sign-in code for a pass, and renews it. The long-lived token goes back to the
browser sealed with a key only the relay has. It keeps nothing.

To set it up for your own relay:

1. In Google Cloud, enable the **Google Drive API**.
2. Under **Google Auth Platform**, fill in **Branding**, and add the scopes `openid`,
   `userinfo.email`, `drive.appdata` and `drive.file` under **Data Access**.
3. Make a **Web application** client. Add each address Scribecue runs at as a JavaScript
   origin, and the same address with `/google.html` as a redirect URI.
4. Put the client id in `.env`, as `SCRIBECUE_GOOGLE_CLIENT_ID`.
5. Store the secrets, from this folder:

   ```sh
   npx wrangler secret put GOOGLE_CLIENT_SECRET
   openssl rand -base64 32 | npx wrangler secret put GOOGLE_SEAL_KEY
   ```

6. Run `npm run deploy`, then rebuild Scribecue.

Changing `GOOGLE_SEAL_KEY` disconnects every browser. People connect again.

For videos sent with shared projects, people download from the owner's Drive without
signing in. That needs an API key:

1. In the same Google Cloud project, under **APIs & Services → Credentials**, create an
   **API key**.
2. Under **API restrictions**, allow only the **Google Drive API**.
3. Under **Application restrictions**, choose **Websites**, and add each address Scribecue
   runs at, such as `https://scribecue.example.com/*` and `http://localhost:8484/*`.
4. Put it in `.env`, as `SCRIBECUE_GOOGLE_API_KEY`, and rebuild Scribecue. It's seen by anyone using the app; the
   restrictions are what protect it.

## Limits

| What | Limit |
|---|---|
| One message | 2 MB, or 24 MB sent in parts |
| One project | 64 MB |
| Links on at once | 30 |
| Links turned off, kept for checking | 200 |
| Browsers kept for each link turned off | 50 |
| The signed list of links | 500,000 characters |
| Connections from one address | about 120 a minute |
| New projects from one address | 10 an hour |
| Deleted after nobody opens it for | 180 days |
