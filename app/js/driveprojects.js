// Projects in Google Drive: the parts that need no browser or network, so they can be tested.
// The Drive calls are in googledrive.js.

export const FOLDER = 'Scribecue';
// Marks a file as a Scribecue project, so the list finds it among the app's files.
export const MARK = { key: 'scribecue', value: 'project' };
const EXT = '.scribecue';

// A name for a copy that none of `taken` has: "Pilot.scribecue" → "Pilot (2).scribecue".
export function copyName(name, taken) {
  const lower = new Set(taken.map((n) => n.toLowerCase()));
  const ext = name.toLowerCase().endsWith(EXT) ? name.slice(-EXT.length) : '';
  const base = name.slice(0, name.length - ext.length).replace(/ \(\d+\)$/, '');
  if (!lower.has(name.toLowerCase())) return name;
  for (let n = 2; ; n++) {
    const next = `${base} (${n})${ext}`;
    if (!lower.has(next.toLowerCase())) return next;
  }
}

// The list Open from Google Drive shows, newest first: the name has every word typed.
export function filterProjects(files, text = '') {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return files
    .filter((f) => words.every((w) => f.name.toLowerCase().includes(w)))
    .sort((a, b) => (a.modifiedTime < b.modifiedTime ? 1 : a.modifiedTime > b.modifiedTime ? -1 : 0));
}

// Which projects have their video in Drive too. Only the project file says, so each is read
// once, and `known` keeps the answer for as long as the file's revision is the same:
// project id → { rev, video }, video being the Drive id of its video, or ''.
export const isKnown = (known, f) => !!f.headRevisionId && known[f.id]?.rev === f.headRevisionId && typeof known[f.id].video === 'string';
// `known` without projects that are gone from Drive.
export const stillThere = (known, files) => Object.fromEntries(files.filter((f) => isKnown(known, f)).map((f) => [f.id, known[f.id]]));
// The list's tabs, [{ key, title, files }], All first. there: the ids of the videos in Drive now, as one
// may have been deleted there since. Projects that couldn't be read aren't guessed at: they get
// a tab of their own, only when there are some.
export function videoTabs(files, known, there) {
  const has = [], hasnt = [], unsure = [];
  for (const f of files) (!isKnown(known, f) ? unsure : there.has(known[f.id].video) ? has : hasnt).push(f);
  return [{ key: 'all', title: 'All', files }, { key: 'with', title: 'Video in Drive', files: has }, { key: 'without', title: 'Video not in Drive', files: hasnt },
    ...(unsure.length ? [{ key: 'unsure', title: 'Couldn’t check', files: unsure }] : [])];
}
// The tab to show for a search: the one chosen, or All when only the others have a match.
export const tabToShow = (tabs, key) => (tabs.find((t) => t.key === key && (t.files.length || !tabs[0].files.length)) || tabs[0]).key;

// What a Drive project is kept as in this browser, to save to it again after a reload.
export const isDriveRef = (v) => !!v && v.kind === 'drive' && typeof v.id === 'string' && typeof v.name === 'string';
export const driveRef = (h) => ({ kind: 'drive', id: h.id, name: h.name, revision: h.revision || '' });

// Runs jobs one after another, each starting when the one before has finished, failed or not.
// Saves to Drive go through one, so a save never reads the file while another is writing it,
// which would look like a change made elsewhere.
export function oneAtATime() {
  let last = Promise.resolve();
  return (job) => {
    const run = last.then(job, job);
    last = run.catch(() => {});
    return run;
  };
}

// Whether the copy in Drive changed since this browser last read or wrote it.
export const changedElsewhere = (known, now) => !!known && !!now && known !== now;

// What to do about the open project, from Drive's copy of it (`meta`, or null when it's
// gone): 'same', 'gone' (saving puts it back, as before), 'open' (newer there, nothing unsaved
// here: open it) or 'ask' (newer there, and changes here that it doesn't have).
export function newerInDrive(known, meta, dirty) {
  if (!meta || meta.trashed) return 'gone';
  if (!changedElsewhere(known, meta.headRevisionId)) return 'same';
  return dirty ? 'ask' : 'open';
}

// Where a new project's first save goes, as the setting "Save new projects" says: 'ask',
// 'local' or 'drive'. Drive only counts when it's connected for projects; otherwise saving
// works as it always did. A setting synced from a browser with Drive falls back the same way.
export const SAVE_NEW = 'saveNew';
export const SAVE_NEW_CHOICES = ['ask', 'local', 'drive'];
export function firstSaveGoes(setting, driveReady) {
  if (!driveReady) return 'local';
  return SAVE_NEW_CHOICES.includes(setting) ? setting : 'ask';
}

// The name someone typed for a new project, made safe as a file name, without the extension.
// Falls back to `fallback` when nothing usable is left.
export function projectName(typed, fallback, ext = EXT) {
  let n = String(typed ?? '').replace(/[\u0000-\u001f<>:"/\\|?*]/g, ' ').replace(/\s+/g, ' ').trim();
  if (n.toLowerCase().endsWith(ext.toLowerCase())) n = n.slice(0, -ext.length).trim();
  n = n.replace(/^\.+|\.+$/g, '').trim().slice(0, 120).trim();
  return n || fallback;
}
