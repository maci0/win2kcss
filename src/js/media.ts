/** Media player transport bar for `<audio>` and `<video>` elements. */
import { emit } from "./dom.js";

/** Formats seconds as `MM:SS`. */
function clockTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const whole = Math.floor(seconds);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/**
 * Connects a `.win2k-media` transport bar (`[data-media="play" | "stop" | "mute" | "seek" | "volume"]`
 * and `.win2k-media-time`) to an `<audio>` or `<video>` element (passed directly, inside `bar`,
 * or referenced by `bar`'s `aria-controls`). Emits bubbling `win2k:change` on `bar`.
 */
export function mediaBar(
  bar: HTMLElement,
  { media, signal }: { media?: HTMLMediaElement | null; signal?: AbortSignal } = {},
) {
  if (signal?.aborted) return;
  const ref = bar.getAttribute("aria-controls");
  const target = media ?? bar.querySelector("audio, video") ?? (ref ? document.getElementById(ref) : null);
  if (!(target instanceof HTMLMediaElement)) return;

  const playBtn = bar.querySelector('[data-media="play"]') as HTMLButtonElement | null;
  const stopBtn = bar.querySelector('[data-media="stop"]') as HTMLButtonElement | null;
  const muteBtn = bar.querySelector('[data-media="mute"]') as HTMLButtonElement | null;
  const seek = bar.querySelector('[data-media="seek"]') as HTMLInputElement | null;
  const volume = bar.querySelector('[data-media="volume"]') as HTMLInputElement | null;
  const readout = bar.querySelector(".win2k-media-time") as HTMLElement | null;

  let scrubbing = false;
  const endScrub = () => {
    if (!scrubbing) return;
    scrubbing = false;
    sync();
  };

  const sync = () => {
    const playing = !target.paused && !target.ended;
    if (playBtn) {
      playBtn.setAttribute("aria-pressed", String(playing));
      playBtn.setAttribute("aria-label", playing ? "Pause" : "Play");
    }
    if (muteBtn) {
      muteBtn.setAttribute("aria-pressed", String(target.muted));
      muteBtn.setAttribute("aria-label", target.muted ? "Unmute" : "Mute");
    }
    if (seek && !scrubbing) {
      const dur = Number.isFinite(target.duration) && target.duration > 0 ? target.duration : 0;
      seek.max = String(dur || 100);
      seek.value = String(dur ? target.currentTime : 0);
    }
    if (volume) volume.value = String(Math.round((target.muted ? 0 : target.volume) * 100));
    if (readout) readout.textContent = `${clockTime(target.currentTime)} / ${clockTime(target.duration)}`;
  };

  playBtn?.addEventListener(
    "click",
    () => {
      if (target.paused || target.ended) void target.play().then(sync, sync);
      else target.pause();
      sync();
      emit(bar, "change", { playing: !target.paused });
    },
    { signal },
  );

  stopBtn?.addEventListener(
    "click",
    () => {
      target.pause();
      target.currentTime = 0;
      sync();
      emit(bar, "change", { playing: false, currentTime: 0 });
    },
    { signal },
  );

  muteBtn?.addEventListener(
    "click",
    () => {
      target.muted = !target.muted;
      sync();
      emit(bar, "change", { muted: target.muted });
    },
    { signal },
  );

  seek?.addEventListener(
    "pointerdown",
    () => {
      scrubbing = true;
    },
    { signal },
  );
  seek?.addEventListener("change", endScrub, { signal });
  window.addEventListener("pointerup", endScrub, { signal });
  window.addEventListener("pointercancel", endScrub, { signal });
  seek?.addEventListener(
    "input",
    () => {
      const value = Number(seek.value);
      const dur = Number.isFinite(target.duration) && target.duration > 0 ? target.duration : 0;
      const clamped = dur ? Math.max(0, Math.min(dur, value)) : 0;
      if (dur) target.currentTime = clamped;
      if (readout) readout.textContent = `${clockTime(dur ? clamped : 0)} / ${clockTime(target.duration)}`;
      emit(bar, "change", { currentTime: target.currentTime });
    },
    { signal },
  );

  volume?.addEventListener(
    "input",
    () => {
      const level = Math.max(0, Math.min(1, Number(volume.value) / 100));
      target.volume = level;
      target.muted = level === 0;
      sync();
      emit(bar, "change", { volume: target.volume, muted: target.muted });
    },
    { signal },
  );

  for (const name of ["play", "pause", "ended", "timeupdate", "loadedmetadata", "durationchange", "volumechange"]) {
    target.addEventListener(name, sync, { signal });
  }
  sync();
}
