// Picking a character's picture from the video: a layer over the paused picture to drag a
// box round someone, or take the whole frame. The sums are in characters.js.
import { containRect, cropRect, dragBox, picSize, MIN_BOX } from './characters.js';

let open = null; // the picker showing, so a second press doesn't start another

// Resolves with { data (base64 JPEG), at, url } or null if stopped. who: the name shown in
// the hint, when adding a picture to someone already in the list.
export function pickFromVideo(video, { who = '' } = {}) {
  if (open) { open.focus(); return Promise.resolve(null); }
  const r = video.getBoundingClientRect();
  if (!video.videoWidth || r.width < 40 || r.height < 30) return Promise.resolve(null);
  const shown = containRect(r.width, r.height, video.videoWidth, video.videoHeight);

  const layer = document.createElement('div');
  layer.className = 'charpick';
  layer.tabIndex = -1;
  layer.setAttribute('role', 'dialog');
  layer.setAttribute('aria-label', 'Pick a character from the video');
  Object.assign(layer.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  const pic = document.createElement('div');
  pic.className = 'charpick-pic';
  Object.assign(pic.style, { left: `${shown.x}px`, top: `${shown.y}px`, width: `${shown.w}px`, height: `${shown.h}px` });
  const box = document.createElement('div');
  box.className = 'charpick-box';
  box.hidden = true;
  const bar = document.createElement('div');
  bar.className = 'charpick-bar';
  const hint = document.createElement('span');
  hint.textContent = who ? `Drag a box round ${who}` : 'Drag a box round the person';
  const whole = document.createElement('button');
  whole.textContent = 'Whole frame';
  whole.dataset.tip = 'Use the whole picture, as it is now (Enter)';
  const cancel = document.createElement('button');
  cancel.textContent = 'Cancel';
  cancel.dataset.tip = 'Esc';
  bar.append(hint, whole, cancel);
  layer.append(pic, box, bar);
  document.body.append(layer);
  layer.focus();

  return new Promise((done) => {
    const finish = (out) => {
      open = null;
      layer.remove();
      removeEventListener('resize', stop);
      done(out);
    };
    const stop = () => finish(null);
    const take = (b) => {
      const crop = cropRect(b, shown, video.videoWidth, video.videoHeight);
      if (!crop) return false;
      const { w, h } = picSize(crop.sw, crop.sh);
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      try {
        cv.getContext('2d').drawImage(video, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, w, h);
        const url = cv.toDataURL('image/jpeg', 0.85);
        finish({ data: url.slice(url.indexOf(',') + 1), at: video.currentTime, url });
      } catch { finish(null); }
      return true;
    };
    open = layer;
    addEventListener('resize', stop);
    cancel.addEventListener('click', stop);
    whole.addEventListener('click', () => take(shown));
    let from = null;
    const at = (e) => { const l = layer.getBoundingClientRect(); return { x: e.clientX - l.left, y: e.clientY - l.top }; };
    const draw = (b) => {
      box.hidden = false;
      Object.assign(box.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px` });
    };
    layer.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || bar.contains(e.target)) return;
      e.preventDefault();
      from = at(e);
      layer.setPointerCapture(e.pointerId);
      draw({ ...from, w: 0, h: 0 });
    });
    layer.addEventListener('pointermove', (e) => { if (from) draw(dragBox(from, at(e), shown)); });
    layer.addEventListener('pointerup', (e) => {
      if (!from) return;
      const b = dragBox(from, at(e), shown);
      from = null;
      if (b.w < MIN_BOX || b.h < MIN_BOX || !take(b)) { box.hidden = true; hint.textContent = 'Drag a bigger box, round the person'; }
    });
    layer.addEventListener('pointercancel', () => { from = null; box.hidden = true; });
    // The editor's keys stay out of it while picking.
    layer.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); stop(); }
      else if (e.key === 'Enter' && !bar.contains(e.target)) { e.preventDefault(); take(shown); }
    });
  });
}
