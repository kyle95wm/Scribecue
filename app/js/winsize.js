// The smallest page Scribecue is made for, in CSS px: the space inside the browser, after
// its tabs, address bar and bookmarks. Below it, parts of the window are cut off.
export const MIN_W = 720;
export const MIN_H = 500;

export const tooSmall = (w, h) => w < MIN_W || h < MIN_H;

// Says when to tell someone the window is too small: once each time it becomes too small,
// not again while it stays so.
export function sizeWatcher() {
  let was = false;
  return (w, h) => {
    const now = tooSmall(w, h);
    const say = now && !was;
    was = now;
    return say;
  };
}
