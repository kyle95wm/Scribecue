// Google Drive: connecting it, and keeping settings in step through it. What's synced and
// how the two sides are brought together is in drivesync.js; this is the browser's part.
//
// Signing in opens Google's page in a window of its own. Google sends it back to
// google.html here with a code, which the relay swaps for a pass (see relay/src/google.js).
// The relay seals the long-lived part, so this browser keeps it without being able to use it
// anywhere but through the relay. Passes last an hour and are renewed as needed.
import { GOOGLE_CLIENT_ID, GOOGLE_API_KEY, SIGNIN } from './config.js';
import {
  SYNC_FILE, STATE, AUTH, KEYS, CHANNEL, syncedSettings, syncedSecrets, localValues, readState, readRemote,
  noteChanges, merge, nextState, writeValues, shareNames, isShare, SHARE,
} from './drivesync.js';
import { FOLDER, MARK, copyName, driveRef, changedElsewhere, oneAtATime, SAVE_NEW, SAVE_NEW_CHOICES, firstSaveGoes } from './driveprojects.js';

// drive.appdata: the hidden folder settings sync in. drive.file: only files Scribecue made,
// for projects.
const SCOPES = 'openid email https://www.googleapis.com/auth/drive.appdata https://www.googleapis.com/auth/drive.file';
const API = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const ABOUT = 'https://www.googleapis.com/drive/v3/about';
// What Drive says when the account has no room left.
const FULL = /storageQuotaExceeded|storage quota has been exceeded/i;
const LOOK = 15000; // how often to look for settings changed here, while visible
const SETTLE = 2000; // wait this long after a change before syncing it
const FRESH = 30000; // coming back to the window syncs if it's been longer than this
const START = 10000; // changes from Drive this soon after opening, before anything's touched, reload now

const $ = (id) => document.getElementById(id);
const loaded = Date.now();
let touched = false;
let opening = true; // the sync as Scribecue opens hasn't finished
let auth = readAuth(); // { sealed, email }
let access = null; // { token, until }
let status = { kind: auth ? 'idle' : 'off', text: '' };
let running = null, again = false, settleTimer = 0, waiting = null;
let hooks = { toast: () => {}, beforeReload: () => {}, projectSaved: () => {}, projectCopied: () => {}, openProject: () => '', sharesChanged: () => {} };

function readAuth() {
  try { const a = JSON.parse(localStorage.getItem(AUTH)); return a && typeof a.sealed === 'string' ? a : null; } catch { return null; }
}
const readLocalState = () => readState(localStorage.getItem(STATE));
function saveState(s) { const { first, ...keep } = s; localStorage.setItem(STATE, JSON.stringify(keep)); }

export const canConnect = () => !!GOOGLE_CLIENT_ID;
export const connected = () => !!auth;
// Whether this connection lets Scribecue keep projects in Drive. Connections made before it
// could (settings only) connect again once.
export const canProjects = () => !!auth?.projects;

// Where a new project's first save goes: 'ask', 'local' or 'drive' (Settings → Google Drive).
const readSaveNew = () => { try { return localStorage.getItem('scribecue.' + SAVE_NEW); } catch { return null; } };
export const firstSave = () => firstSaveGoes(readSaveNew(), canConnect() && canProjects());
export function setSaveNew(v) {
  if (!SAVE_NEW_CHOICES.includes(v)) return;
  try { localStorage.setItem('scribecue.' + SAVE_NEW, v); } catch { /* blocked */ }
  render();
}

class SyncError extends Error {
  constructor(code, message) { super(message || code); this.code = code; }
}

// ---- signing in

const b64u = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const random = (n) => b64u(crypto.getRandomValues(new Uint8Array(n)));

async function helper(path, body) {
  let r;
  try {
    r = await fetch(`${SIGNIN}/google/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  } catch { throw new SyncError('offline', 'Scribecue’s sign-in service couldn’t be reached'); }
  if (r.status === 403) throw new SyncError('origin', 'Google Drive can’t be connected from this address');
  if (r.status === 429) throw new SyncError('busy', 'too many tries. Wait a minute');
  const data = await r.json().catch(() => ({}));
  if (data.error === 'signed-out') throw new SyncError('signed-out', 'Google Drive was disconnected');
  if (data.error === 'not-set-up') throw new SyncError('not-set-up', 'connecting Google Drive isn’t set up yet');
  if (!r.ok || data.error) throw new SyncError('refused', `Google said ${data.error || r.status}`);
  return data;
}

// Must start from a click, or the browser blocks the window. Resolves true once connected.
export async function connect() {
  if (!canConnect()) return false;
  touched = true;
  const win = window.open('', 'scribecueGoogle', 'popup,width=500,height=650');
  if (!win) { show(auth ? 'error' : 'off', 'Your browser blocked the Google window. Allow pop-ups for this page, then try again.'); hooks.toast('Your browser blocked the Google window. Allow pop-ups for Scribecue, then try again'); return false; }
  const verifier = random(32), state = random(16);
  const challenge = b64u(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  Object.entries({
    client_id: GOOGLE_CLIENT_ID, redirect_uri: `${location.origin}/google.html`, response_type: 'code', scope: SCOPES,
    access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true',
    code_challenge: challenge, code_challenge_method: 'S256', state,
  }).forEach(([k, v]) => url.searchParams.set(k, v));
  win.location.href = url.href;
  show('waiting', 'Finish connecting in the Google window.');
  try {
    const code = await answer(state);
    show('waiting', 'Connecting…');
    const got = await helper('token', { code, verifier });
    if (!got.scope.includes('drive.appdata')) throw new SyncError('scope', 'Google Drive wasn’t allowed. Connect again and tick the box for Scribecue’s files');
    const fresh = !auth;
    auth = { sealed: got.sealed, email: got.email, projects: got.scope.includes('drive.file') };
    access = { token: got.access, until: Date.now() + got.expires * 1000 };
    folder = '';
    localStorage.setItem(AUTH, JSON.stringify(auth));
    if (fresh) localStorage.removeItem(STATE); // a first sync: Drive's settings win
    await syncNow();
    return true;
  } catch (e) {
    if (e.code === 'replaced') return false;
    const msg = e.code === 'cancelled' ? '' : `Couldn’t connect Google Drive: ${e.message}.`;
    show(auth ? 'error' : 'off', msg);
    if (msg) hooks.toast(msg.replace(/\.$/, ''));
    return false;
  }
}

// The code from google.html, sent on a channel rather than to the window that opened it:
// Google's pages cut that link on the way.
function answer(state) {
  if (waiting) waiting.reject(new SyncError('replaced'));
  return new Promise((resolve, reject) => {
    const ch = new BroadcastChannel(CHANNEL);
    const done = () => { ch.close(); waiting = null; };
    waiting = { reject: (e) => { done(); reject(e); } };
    ch.onmessage = ({ data }) => {
      if (!data || data.state !== state) return;
      done();
      if (data.code) resolve(data.code);
      else reject(new SyncError(data.error === 'access_denied' ? 'cancelled' : 'refused', `Google said ${data.error || 'no'}`));
    };
  });
}

export async function disconnect() {
  const was = auth;
  auth = null; access = null; folder = '';
  localStorage.removeItem(AUTH);
  localStorage.removeItem(STATE);
  show('off', 'Disconnected. Your settings stay in this browser, and in Google Drive.');
  if (was) helper('revoke', { sealed: was.sealed }).catch(() => {});
}

async function token() {
  if (access && access.until > Date.now() + 60000) return access.token;
  if (!auth) throw new SyncError('signed-out', 'Google Drive isn’t connected');
  try {
    const got = await helper('refresh', { sealed: auth.sealed });
    access = { token: got.access, until: Date.now() + got.expires * 1000 };
    return access.token;
  } catch (e) {
    if (e.code === 'signed-out') { auth = null; localStorage.removeItem(AUTH); localStorage.removeItem(STATE); }
    throw e;
  }
}

// ---- Drive

async function drive(url, opts = {}, retry = true) {
  const t = await token();
  let r;
  const { also, ...rest } = opts; // `also`: statuses that aren't failures here, such as 308
  try { r = await fetch(url, { ...rest, headers: { ...rest.headers, authorization: `Bearer ${t}` } }); } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new SyncError('offline', 'Google Drive couldn’t be reached');
  }
  if (also?.includes(r.status)) return r;
  if (r.status === 401 && retry) { access = null; return drive(url, opts, false); }
  if (r.status === 404) throw new SyncError('gone', 'not found');
  const refusal = r.status === 403 ? await r.clone().text().catch(() => '') : '';
  if (FULL.test(refusal)) throw new SyncError('full', 'your Google Drive is full');
  if (r.status === 403 && /insufficient|scope/i.test(refusal)) {
    if (auth) { auth.projects = false; localStorage.setItem(AUTH, JSON.stringify(auth)); }
    throw new SyncError('scope', 'Scribecue isn’t allowed to keep projects in your Drive. Connect Google Drive again');
  }
  if (!r.ok) throw new SyncError('drive', `Google Drive said ${r.status}`);
  return r;
}
async function findFile() {
  const q = encodeURIComponent(`name='${SYNC_FILE}'`);
  const r = await drive(`${API}?spaces=appDataFolder&q=${q}&fields=files(id)&orderBy=modifiedTime desc`);
  return (await r.json()).files?.[0]?.id || '';
}
async function readFile(id) {
  const r = await drive(`${API}/${encodeURIComponent(id)}?alt=media`);
  try { return await r.json(); } catch { return { damaged: true }; }
}
async function createFile(body) {
  const boundary = 'scribecue' + random(12);
  const meta = { name: SYNC_FILE, parents: ['appDataFolder'], mimeType: 'application/json' };
  const text = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n` +
    `--${boundary}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(body)}\r\n--${boundary}--`;
  const r = await drive(`${UPLOAD}?uploadType=multipart&fields=id`, { method: 'POST', headers: { 'content-type': `multipart/related; boundary=${boundary}` }, body: text });
  return (await r.json()).id;
}
async function writeFile(id, body) {
  await drive(`${UPLOAD}/${encodeURIComponent(id)}?uploadType=media`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
}

// ---- projects
//
// Kept in a Scribecue folder in My Drive, which people can see. Scribecue only reaches files
// it made itself. A project opened from Drive gets a stand-in for a file handle
// (driveHandle), so saving and autosave treat it like a file on this computer.

let folder = '';
const FIELDS = 'id,name,headRevisionId,modifiedTime,trashed';

async function folderId() {
  if (folder) return folder;
  const q = encodeURIComponent(`name='${FOLDER}' and mimeType='application/vnd.google-apps.folder' and trashed=false`);
  const found = (await (await drive(`${API}?q=${q}&fields=files(id)&spaces=drive`)).json()).files?.[0]?.id;
  if (found) return (folder = found);
  const r = await drive(`${API}?fields=id`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: FOLDER, mimeType: 'application/vnd.google-apps.folder' }) });
  return (folder = (await r.json()).id);
}

// Every project Scribecue saved to this Drive, from any computer.
export async function listProjects() {
  const q = encodeURIComponent(`appProperties has { key='${MARK.key}' and value='${MARK.value}' } and trashed=false`);
  const r = await drive(`${API}?q=${q}&fields=files(${FIELDS})&pageSize=500&orderBy=modifiedTime desc&spaces=drive`);
  return (await r.json()).files || [];
}

// The ids of every project's own video in this Drive, and one project's file as text, to tell
// which projects have theirs there.
export const listProjectVideos = async (signal) => new Set((await listAll(`appProperties has { key='${MARK.key}' and value='project-video' } and trashed=false`, 'id', '', signal)).map((f) => f.id));
export const readProject = async (id, signal) => (await drive(`${API}/${encodeURIComponent(id)}?alt=media`, { signal })).text();

async function names() {
  const q = encodeURIComponent(`'${await folderId()}' in parents and trashed=false`);
  return ((await (await drive(`${API}?q=${q}&fields=files(name)&pageSize=1000`)).json()).files || []).map((f) => f.name);
}

// A new project file in the Scribecue folder, named so it doesn't clash with another there.
export async function createProject(name, blob) {
  const meta = { name: copyName(name, await names()), parents: [await folderId()], mimeType: 'application/json', appProperties: { [MARK.key]: MARK.value } };
  const boundary = 'scribecue' + random(12);
  const body = new Blob([
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n`,
    blob, `\r\n--${boundary}--`,
  ]);
  const r = await drive(`${UPLOAD}?uploadType=multipart&fields=${FIELDS}`, { method: 'POST', headers: { 'content-type': `multipart/related; boundary=${boundary}` }, body });
  const f = await r.json();
  return driveHandle({ id: f.id, name: f.name, revision: f.headRevisionId });
}

// Writes a project back. If it changed in Drive since this browser read or wrote it, or is
// gone, it's saved beside it as a copy instead, and the handle moves to the copy: nothing is
// overwritten. Returns why it made a copy, or '', and the name it had in Drive.
async function writeProject(h, blob) {
  let now = null;
  try { now = await (await drive(`${API}/${encodeURIComponent(h.id)}?fields=${FIELDS}`)).json(); } catch (e) { if (e.code !== 'gone') throw e; }
  const why = !now || now.trashed ? 'gone' : changedElsewhere(h.revision, now.headRevisionId) ? 'changed' : '';
  // Renamed in Drive: saving follows the new name. A rename isn't a change to the project.
  if (now?.name && !now.trashed) h.name = now.name;
  const was = h.name;
  if (why) {
    const copy = await createProject(h.name, blob);
    Object.assign(h, { id: copy.id, name: copy.name, revision: copy.revision });
    return [why, was];
  }
  const r = await drive(`${UPLOAD}/${encodeURIComponent(h.id)}?uploadType=media&fields=${FIELDS}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: blob });
  const f = await r.json();
  Object.assign(h, { revision: f.headRevisionId, name: f.name || h.name });
  return ['', was];
}

// Drive's copy of a project as it is now: its name and revision, without the project
// itself. Null when it's gone.
export async function projectInfo(h) {
  try { return await (await drive(`${API}/${encodeURIComponent(h.id)}?fields=${FIELDS}`)).json(); } catch (e) { if (e.code === 'gone') return null; throw e; }
}

// One save to Drive at a time, so autosave and Save never overlap.
const writes = oneAtATime();

// A project in Drive, behaving enough like a FileSystemFileHandle for saving, autosave and
// Recents. Kept in storage as driveRef(handle).
export function driveHandle(ref) {
  const h = {
    kind: 'drive', id: ref.id, name: ref.name, revision: ref.revision || '',
    ref: () => driveRef(h),
    queryPermission: async () => (auth ? 'granted' : 'prompt'),
    requestPermission: async () => (auth ? 'granted' : 'denied'),
    isSameEntry: async (o) => o?.kind === 'drive' && o.id === h.id,
    async getFile() {
      const meta = await (await drive(`${API}/${encodeURIComponent(h.id)}?fields=${FIELDS}`)).json();
      if (meta.trashed) throw new SyncError('gone', 'it’s in the Drive bin');
      const text = await (await drive(`${API}/${encodeURIComponent(h.id)}?alt=media`)).text();
      Object.assign(h, { name: meta.name, revision: meta.headRevisionId });
      return new File([text], meta.name, { type: 'application/json' });
    },
    async createWritable() {
      const parts = [];
      return {
        write: async (x) => { parts.push(x); },
        close: async () => {
          const [why, was] = await writes(() => writeProject(h, new Blob(parts, { type: 'application/json' })));
          // Kept with the revision just written, so the next save after a reload isn't
          // taken for a change made elsewhere.
          hooks.projectSaved(h);
          if (why) hooks.projectCopied(h, was, why);
        },
      };
    },
  };
  return h;
}

// ---- a shared project's video (sharedvideo.js)
//
// Sealed on this computer, then uploaded in pieces to the Scribecue folder, with an upload
// Drive can carry on with if a piece fails. Anyone with the file's id may read it: it's
// useless without the key, which only the shared project holds.

// `sealedSize`: the file's size. `count`: how many upload requests. `send(n, to)` sends
// request n's bytes to `to` = { session, token } from elsewhere (a worker, so the page never
// copies them), and resolves to { status, id, error }. `progress(sent)`. Resolves to the new
// file's id. A full Drive fails with the code 'full'. own: a project's own video
// (projectvideo.js), which stays private to this Google account.
export async function uploadVideo({ name, sealedSize, count, send, progress = () => {}, signal, sizes, own = false }) {
  const meta = { name, parents: [await folderId()], mimeType: 'application/octet-stream', appProperties: { [MARK.key]: own ? 'project-video' : 'video' } };
  const r = await drive(`${UPLOAD}?uploadType=resumable&fields=id`, {
    method: 'POST', signal, body: JSON.stringify(meta),
    headers: { 'content-type': 'application/json; charset=UTF-8', 'x-upload-content-type': 'application/octet-stream', 'x-upload-content-length': String(sealedSize) },
  });
  const session = r.headers.get('location');
  if (!session) throw new SyncError('drive', 'Google Drive didn’t start the upload');
  let id = '';
  for (let n = 0; n < count; n++) {
    const end = sizes(n).end - 1;
    for (let tries = 0, again401 = true; ; tries++) {
      if (signal?.aborted) throw new DOMException('Stopped', 'AbortError');
      const got = await send(n, { session, token: await token() });
      if (signal?.aborted) throw new DOMException('Stopped', 'AbortError');
      if (got.status === 308) break;
      if (got.status === 200 || got.status === 201) { id = got.id || ''; break; }
      if (got.status === 401 && again401) { again401 = false; access = null; tries--; continue; }
      if (got.error === 'unreadable') throw new SyncError('unreadable', 'the video couldn’t be read');
      if (FULL.test(got.reason || '')) throw new SyncError('full', 'your Google Drive is full');
      if (got.status === 404 || tries >= 4 || (got.status && got.status < 500 && got.status !== 429)) throw new SyncError('drive', `Google Drive said ${got.status || 'nothing'}`);
      await new Promise((ok) => setTimeout(ok, 1500 * (tries + 1)));
      // Where Drive got to: if it has this piece already, go on.
      const now = await drive(session, { method: 'PUT', signal, also: [308], headers: { 'content-range': `bytes */${sealedSize}` } }).catch(() => null);
      if (now && now.status !== 308) { id = (await now.json()).id || ''; break; }
      if (Number(now?.headers.get('range')?.match(/-(\d+)$/)?.[1] ?? -1) >= end) break;
    }
    progress(end + 1);
  }
  if (!id) throw new SyncError('drive', 'Google Drive didn’t finish the upload');
  if (!own) await anyoneMayRead(id, signal);
  return id;
}
// Lets anyone with a file's id read it. A refusal deletes the file, as it's no use unshared,
// unless it's kept: a project's own video.
async function anyoneMayRead(id, signal, keep = false) {
  try {
    await drive(`${API}/${encodeURIComponent(id)}/permissions?fields=id`, { method: 'POST', signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ role: 'reader', type: 'anyone' }) });
  } catch (e) {
    if (!keep) await deleteVideo(id).catch(() => {});
    if (e.code === 'drive') throw new SyncError('anyone', 'your Google account doesn’t allow sharing files with anyone who has the link');
    throw e;
  }
}

// A project's own video, shared with the project: opened to anyone with its id, and made
// private again. One that's gone already is private enough.
export const openToAnyone = (id) => anyoneMayRead(id, undefined, true);
export async function makePrivate(id) {
  const at = `${API}/${encodeURIComponent(id)}/permissions`;
  try {
    const all = (await (await drive(`${at}?fields=permissions(id,type)`)).json()).permissions || [];
    for (const p of all) if (p.type === 'anyone') await drive(`${at}/${encodeURIComponent(p.id)}`, { method: 'DELETE' });
  } catch (e) { if (e.code !== 'gone') throw e; }
}

// ---- recording files sent through Drive (recdrive.js)
//
// The latest version of a recording file, sealed, in the Scribecue folder. Made empty first,
// so its id can go in the recording file, then written. Each version is written over it, so
// the id and who may read it stay the same.

// A new, empty file for a recording, readable by anyone with its id. Resolves to the id.
export async function newRecordingFile(name) {
  const meta = { name, parents: [await folderId()], mimeType: 'application/octet-stream', appProperties: { [MARK.key]: 'recording' } };
  const r = await drive(`${API}?fields=id`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(meta) });
  const { id } = await r.json();
  if (!id) throw new SyncError('drive', 'Google Drive didn’t make the file');
  await anyoneMayRead(id);
  return id;
}
// Writes a version over a recording's file. Fails with the code 'gone' when this Google
// account can't reach it: deleted, or made by another account.
export async function writeRecordingFile(id, bytes) {
  await drive(`${UPLOAD}/${encodeURIComponent(id)}?uploadType=media&fields=id`, { method: 'PATCH', headers: { 'content-type': 'application/octet-stream' }, body: bytes });
}

// ---- a project's takes (drivetakes.js, takesync.js)
//
// A folder in the Scribecue folder, found by the recording's key, laid out as a session
// folder: session.json, and takes/ with a WAV for each. Private to this Google account.
const FOLDER_TYPE = 'application/vnd.google-apps.folder';
async function listAll(q, fields, more = '', signal) {
  const out = [];
  for (let page = ''; ;) {
    const r = await (await drive(`${API}?q=${encodeURIComponent(q)}&fields=nextPageToken,files(${fields})&pageSize=1000&spaces=drive${more}${page ? `&pageToken=${encodeURIComponent(page)}` : ''}`, { signal })).json();
    out.push(...(r.files || []));
    if (!(page = r.nextPageToken)) return out;
  }
}
async function makeFolder(name, parent, props) {
  const meta = { name, parents: [parent], mimeType: FOLDER_TYPE, ...(props ? { appProperties: props } : {}) };
  const { id } = await (await drive(`${API}?fields=id`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(meta) })).json();
  if (!id) throw new SyncError('drive', 'Google Drive didn’t make the folder');
  return id;
}
// Sends a file in one piece, in an upload Drive lets be any size. Its bytes go from the disk:
// the page doesn't hold them. Resolves to the file as FIELDS gives it.
async function sendFile(meta, blob) {
  const r = await drive(`${UPLOAD}?uploadType=resumable&fields=${FIELDS}`, {
    method: 'POST', body: JSON.stringify(meta),
    headers: { 'content-type': 'application/json; charset=UTF-8', 'x-upload-content-type': meta.mimeType, 'x-upload-content-length': String(blob.size) },
  });
  const session = r.headers.get('location');
  if (!session) throw new SyncError('drive', 'Google Drive didn’t start the upload');
  return (await drive(session, { method: 'PUT', headers: { 'content-type': meta.mimeType }, body: blob })).json();
}
export const driveTakes = {
  // { folder, files, index } of the takes kept under key: the ids of their folder, of takes/
  // and of session.json ('' if it isn't there yet). Null if there are none.
  async find(key) {
    const [f] = await listAll(`appProperties has { key='takesOf' and value='${key}' } and mimeType='${FOLDER_TYPE}' and trashed=false`, 'id', '&orderBy=createdTime');
    if (!f) return null;
    const kids = await listAll(`'${f.id}' in parents and trashed=false`, 'id,name,mimeType');
    const files = kids.find((k) => k.name === 'takes' && k.mimeType === FOLDER_TYPE)?.id || await makeFolder('takes', f.id);
    return { folder: f.id, files, index: kids.find((k) => k.name === 'session.json')?.id || '' };
  },
  async create(name, key) {
    const folder = await makeFolder(name, await folderId(), { [MARK.key]: 'takes', takesOf: key });
    return { folder, files: await makeFolder('takes', folder), index: '' };
  },
  // The takes with a WAV there: a Map of each one's name to its Drive id.
  list: async (files) => new Map((await listAll(`'${files}' in parents and trashed=false`, 'id,name')).map((f) => [f.name, f.id])),
  // The index's revision, or null when it's gone or in the bin.
  async revision(index) {
    const f = await projectInfo({ id: index });
    return f && !f.trashed ? f.headRevisionId || '' : null;
  },
  read: async (index) => (await drive(`${API}/${encodeURIComponent(index)}?alt=media`)).json(),
  // Writes session.json, new when index is ''. Resolves to { index, revision }.
  async write(folder, index, text) {
    const blob = new Blob([text], { type: 'application/json' });
    const f = index ? await (await drive(`${UPLOAD}/${encodeURIComponent(index)}?uploadType=media&fields=${FIELDS}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: blob })).json()
      : await sendFile({ name: 'session.json', parents: [folder], mimeType: 'application/json' }, blob);
    return { index: f.id || index, revision: f.headRevisionId || '' };
  },
  async send(files, name, blob) {
    const f = await sendFile({ name, parents: [files], mimeType: 'audio/wav' }, blob);
    if (!f.id) throw new SyncError('drive', 'Google Drive didn’t finish the upload');
    return f.id;
  },
  get: async (id) => (await drive(`${API}/${encodeURIComponent(id)}?alt=media`)).blob(),
  // To Drive's bin, where it can be brought back for 30 days.
  async bin(id) {
    try { await drive(`${API}/${encodeURIComponent(id)}?fields=id`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ trashed: true }) }); } catch (e) { if (e.code !== 'gone') throw e; }
  },
  space: () => driveSpace(),
};

// How much room is left in this Google account's storage: { limit, usage } in bytes, with
// limit null for an account without one, or null if Drive won't say. Shared by Drive, Gmail
// and Photos.
export async function driveSpace() {
  // A refusal here only means not knowing: it mustn't count as projects not being allowed.
  const r = await drive(`${ABOUT}?fields=storageQuota`, { also: [400, 403] });
  if (!r.ok) return null;
  const q = (await r.json()).storageQuota || {};
  const n = (v) => (v == null || v === '' ? null : Number(v));
  return { limit: n(q.limit), usage: n(q.usage) ?? 0 };
}

// Deletes a shared video, or a recording's file, from Drive. One that's gone already is fine.
export async function deleteVideo(id) {
  try { await drive(`${API}/${encodeURIComponent(id)}`, { method: 'DELETE' }); } catch (e) { if (e.code !== 'gone') throw e; }
}

// Where anyone may download a shared video from, without signing in to Google.
export const canShareVideo = () => !!GOOGLE_API_KEY;
export const videoUrl = (id) => `${API}/${encodeURIComponent(id)}?alt=media&key=${encodeURIComponent(GOOGLE_API_KEY)}`;

// Where a project's own video is downloaded from, with a pass from videoToken: it isn't
// shared. fresh: Google refused the last pass. Resolves to '' when there's none to have.
export const ownVideoUrl = (id) => `${API}/${encodeURIComponent(id)}?alt=media`;
export async function videoToken(fresh = false) {
  if (fresh) access = null;
  try { return await token(); } catch { return ''; }
}

// ---- syncing

const allNames = () => [...syncedSettings(), ...syncedSecrets(), ...shareNames(localStorage)];

// One sync: read Drive's copy, bring the two together, write back what changed.
export function syncNow() {
  if (!auth) return Promise.resolve();
  if (running) { again = true; return running; }
  running = cycle().finally(() => {
    running = null; opening = false;
    if (again) { again = false; syncNow(); }
  });
  return running;
}

async function cycle() {
  if (navigator.onLine === false) return show('offline', 'Not synced: you’re offline. Scribecue syncs when you’re back online.');
  show('syncing', 'Syncing…');
  try {
    const state = readLocalState();
    let id = state.fileId, json = null;
    if (id) {
      try { json = await readFile(id); } catch (e) { if (e.code !== 'gone') throw e; id = ''; }
    }
    if (!id) { id = await findFile(); if (id) json = await readFile(id); }
    const remote = json ? readRemote(json) : null;
    if (json && !remote) throw new SyncError('damaged', 'the copy in Google Drive can’t be read');
    const now = Date.now();
    const local = localValues(localStorage, allNames());
    if (!state.first) state.changed = noteChanges(local, state, now).changed;
    // Shared projects changed both here and elsewhere are combined (driveshares.js), which
    // needs the sharing code: loaded only when there are shared projects.
    const shares = Object.keys(local).some(isShare) || Object.keys(remote?.settings || {}).some(isShare);
    const combine = shares ? (await import('./driveshares.js')).combineShares : null;
    const result = merge({ local, state, remote, now, combine });
    // Shared projects are used straight away, but for the one open now, which waits like a setting.
    const open = SHARE + (hooks.openProject() || ''), ready = {}, held = {};
    for (const [n, v] of Object.entries(result.apply)) (isShare(n) && n !== open ? ready : held)[n] = v;
    const changes = Object.keys(held).length > 0;
    const reloadNow = changes && opening && !touched && now - loaded < START;
    if (result.upload && !remote?.newer) {
      if (id) await writeFile(id, result.file); else id = await createFile(result.file);
    }
    if (reloadNow) writeValues(localStorage, held);
    writeValues(localStorage, ready);
    saveState(nextState({ state, result: { ...result, apply: held }, local, hold: changes && !reloadNow, fileId: id, now }));
    if (Object.keys(ready).length) hooks.sharesChanged(Object.keys(ready).filter((n) => ready[n] !== null && local[n] == null).length);
    if (reloadNow) {
      hooks.beforeReload();
      sessionStorage.setItem(RELOADED, '1');
      location.reload();
      return;
    }
    show('synced', remote?.newer ? 'Some settings come from a newer version of Scribecue, and wait until this one is updated.' : '');
    if (Object.keys(held).some((n) => !isShare(n))) hooks.toast('New settings from Google Drive. They’re used when Scribecue opens again');
  } catch (e) {
    if (!auth) return show('off', `${e.message}. Connect it again to keep syncing.`);
    show(e.code === 'offline' ? 'offline' : 'error', e.code === 'offline'
      ? 'Not synced: Google Drive couldn’t be reached. Scribecue tries again soon.'
      : `Couldn’t sync: ${e.message}.`);
  }
}
const RELOADED = 'scribecue.driveReloaded'; // in sessionStorage, for the toast after reloading

// Looks for settings changed here, and syncs them once they've settled.
function look() {
  if (!auth || document.hidden) return;
  const state = readLocalState();
  if (state.first) return;
  const { changed, any } = noteChanges(localValues(localStorage, allNames()), state, Date.now());
  if (!any) return;
  state.changed = changed;
  saveState(state);
  clearTimeout(settleTimer);
  settleTimer = setTimeout(syncNow, SETTLE);
}

// ---- the Google Drive section in Settings

function show(kind, text) {
  status = { kind, text };
  render();
}

function render() {
  const sec = $('setDrive');
  if (!sec) return;
  $('gdNotSetUp').hidden = canConnect();
  $('gdOff').hidden = !canConnect() || !!auth;
  $('gdOn').hidden = !auth;
  if (auth) $('gdWho').textContent = auth.email || 'your Google account';
  $('gdProjects').hidden = !auth || !!auth.projects;
  $('gdSaveNewRow').hidden = $('gdSaveNewNote').hidden = !auth?.projects;
  $('gdSaveNew').value = firstSaveGoes(readSaveNew(), true);
  const keys = localStorage.getItem('scribecue.' + KEYS) === '1';
  $('gdKeys').setAttribute('aria-pressed', String(keys));
  const st = readLocalState();
  const pending = !!auth && Object.keys(st.pending).length > 0;
  $('gdPending').hidden = !pending;
  let text = status.text;
  if (auth && status.kind === 'synced' && st.synced) {
    text = `Synced at ${new Date(st.synced).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}. ${text}`.trim();
  }
  $('gdStatus').textContent = text;
  $('gdSync').disabled = status.kind === 'syncing';
}

export function initDrive(h) {
  hooks = { ...hooks, ...h };
  addEventListener('pointerdown', () => { touched = true; }, { capture: true, once: true });
  addEventListener('keydown', () => { touched = true; }, { capture: true, once: true });
  $('gdConnect').addEventListener('click', connect);
  $('gdReconnect').addEventListener('click', connect);
  $('gdDisconnect').addEventListener('click', disconnect);
  $('gdSync').addEventListener('click', () => syncNow());
  $('gdReload').addEventListener('click', () => { hooks.beforeReload(); location.reload(); });
  $('gdSaveNew').addEventListener('change', (e) => setSaveNew(e.target.value));
  $('gdKeys').addEventListener('click', () => {
    const on = $('gdKeys').getAttribute('aria-pressed') !== 'true';
    localStorage.setItem('scribecue.' + KEYS, on ? '1' : '0');
    render();
    syncNow();
  });
  setInterval(look, LOOK);
  document.addEventListener('visibilitychange', () => {
    if (!auth) return;
    if (document.hidden) return look();
    if (Date.now() - readLocalState().synced > FRESH) syncNow();
  });
  addEventListener('online', () => syncNow());
  try {
    if (sessionStorage.getItem(RELOADED)) {
      sessionStorage.removeItem(RELOADED);
      hooks.toast('Using your settings from Google Drive');
    }
  } catch { /* fine */ }
  render();
  if (auth) syncNow();
}

export const refreshDrive = render;
