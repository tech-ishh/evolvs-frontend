import { useSyncExternalStore } from 'react';

let muted = false; // default: sound ON
let waiting = false;
const listeners = new Set();

export function setMuted(value) {
  muted = typeof value === 'function' ? value(muted) : value;
  listeners.forEach((l) => l());
}

const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useMuted() {
  return [useSyncExternalStore(subscribe, () => muted), setMuted];
}

function unmuteOnFirstClick() {
  if (waiting) return;
  waiting = true;
  window.addEventListener('click', () => {
    waiting = false;
    setMuted(false);
  }, { once: true, capture: true });
}

export async function playWithSound(video) {
  // ek time par ek j video vage
  document.querySelectorAll('video').forEach((v) => { if (v !== video) v.pause(); });
  video.muted = muted;
  try {
    await video.play();
    return true;
  } catch (err) {
    if (err.name !== 'NotAllowedError') return false;
    video.muted = true;
    setMuted(true);
    unmuteOnFirstClick();
    return video.play().then(() => true).catch(() => false);
  }
}