// A project's video, kept in the writer's own Google Drive beside the project, so both open
// on any computer they connect. Sealed as a shared project's is (sharedvideo.js), but never
// shared: only their Google account can fetch it. The project file says where it is and holds
// its key. No DOM or network here: tested in tests/projectvideo.test.mjs.
import { cleanName, readVideoInfo, videoInfo, isShared, sizeText } from './sharedvideo.js';

const isSource = (s) => !!s && typeof s === 'object' && typeof s.name === 'string' && !!s.name.trim() && Number.isSafeInteger(s.size) && s.size > 0;

// What the project file holds: the video's details, and source, the video a smaller copy was
// made from ({ name, size, duration }). Null unless whole.
export function cleanProjectVideo(v) {
  const info = readVideoInfo(v);
  if (!info) return null;
  const s = v.source;
  return { ...info, ...(isSource(s) ? { source: { name: s.name.slice(0, 300), size: s.size, duration: Number.isFinite(s.duration) && s.duration > 0 ? s.duration : null } } : {}) };
}
export const projectVideo = ({ id, key, file, duration = null, source = null }, at = Date.now()) =>
  cleanProjectVideo({ ...videoInfo({ id, key, name: file.name, size: file.size, type: file.type, duration }, at), ...(source ? { source } : {}) });

// Whether the file open is the smaller copy kept in Drive, rather than the project's own video.
export const isCopy = (v, file) => !!v?.source && isShared(v, file);
// Whether the file open is the video in Drive, or the one its smaller copy was made from.
export const inDriveAlready = (v, file) => !!v && !!file && (isShared(v, file) || (!!v.source && v.source.name === file.name && v.source.size === file.size));
// The video a project is saved with. With the smaller copy open, it's still the full one, so
// the full one opens again on the computer that has it.
export const mediaFor = (v, file, duration = null) => (isCopy(v, file) ? { ...v.source } : { name: file.name, size: file.size, duration });

// A project as it goes in a QC package: without the video's Drive id and key, which would open
// the video to anyone with the package once it's sent through Share. When the smaller copy
// stands in for the full video, its name and size stay (videoCopy), so a reviewer's is still
// known as the project's.
export function forPackage({ driveVideo, ...project }) {
  const v = cleanProjectVideo(driveVideo), m = project.media;
  return v?.source && m?.name === v.source.name && m.size === v.source.size ? { ...project, videoCopy: { name: v.name, size: v.size } } : project;
}
export const cleanVideoCopy = (c) => (isSource(c) ? { name: c.name.slice(0, 300), size: c.size } : null);
// Whether the file open is the smaller copy a package named. media: S.projectMedia, whose
// `copy` is the package's videoCopy.
export const isMediaCopy = (media, file) => !!media?.copy && !!file && media.copy.name === cleanName(file.name) && media.copy.size === file.size;

// The smaller copy's name: the video's, with its height, as an MP4.
export const smallName = (name, height) => `${String(name).replace(/\.[^.]+$/, '')} - ${height}p.mp4`;

// What the Video in Google Drive window says: { now, go, remove }. go: its main button, or ''
// with nothing to add. remove: whether there's a video to delete. openKeys: how to open one.
export function windowText({ video = null, open = null, openKeys = 'Ctrl+Shift+O' }) {
  const there = video ? `${video.name}, ${sizeText(video.size)}, is in your Google Drive${video.source ? `. It’s a smaller copy of ${video.source.name}` : ''}.` : '';
  if (!video) {
    return open ? { now: `${open.name}, ${sizeText(open.size)}, isn’t in your Google Drive yet.`, go: 'Add the video', remove: false }
      : { now: `Open the video first, with ${openKeys}. Then add it here.`, go: '', remove: false };
  }
  if (!open || inDriveAlready(video, open)) return { now: there, go: '', remove: true };
  return { now: `${there} The video open now is ${open.name}, ${sizeText(open.size)}.`, go: 'Use this video instead', remove: true };
}
