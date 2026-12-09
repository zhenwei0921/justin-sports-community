export const MAX_REEL_SECONDS = 90;
export const MAX_REEL_BYTES = 200 * 1024 * 1024;

/** Clamp a trim range to the clip: at least 1 second long, never past the clip, never longer than the reel limit. */
export function clampTrim(start: number, end: number, duration: number, max = MAX_REEL_SECONDS): { start: number; end: number } {
  const d = Math.max(0, duration);
  const s = Math.min(Math.max(0, start), Math.max(0, d - 1));
  const e = Math.min(Math.max(end, s + 1), d, s + max);
  return { start: s, end: e };
}
export const needsTrim = (start: number, end: number, duration: number) => start > 0.05 || end < duration - 0.05;

/** Best recording format this browser can produce, or '' when none (then trimming is unavailable). */
export function pickRecorderType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  return ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find(t => MediaRecorder.isTypeSupported(t)) ?? '';
}

/** Re-record `[start, end]` of a video file in real time. Resolves with a data URL; `onProgress` gets 0..1. */
export async function trimVideo(file: File, start: number, end: number, onProgress: (p: number) => void): Promise<string> {
  const type = pickRecorderType();
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.playsInline = true; video.preload = 'auto'; video.src = url; video.volume = 0;
  const capture = (video as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream;
  if (!type || !capture) { URL.revokeObjectURL(url); throw new Error('unsupported'); }
  try {
    await new Promise<void>((res, rej) => { video.onloadedmetadata = () => res(); video.onerror = () => rej(new Error('read')); });
    await new Promise<void>(res => { video.onseeked = () => res(); video.currentTime = start; });
    const stream = capture.call(video);
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 2_500_000 });
    const chunks: Blob[] = [];
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    const done = new Promise<Blob>(res => { rec.onstop = () => res(new Blob(chunks, { type: type.startsWith('video/mp4') ? 'video/mp4' : 'video/webm' })); });
    rec.start(500); await video.play();
    await new Promise<void>(res => {
      const tick = () => { const p = (video.currentTime - start) / (end - start); onProgress(Math.min(1, Math.max(0, p))); if (video.currentTime >= end || video.ended) res(); else requestAnimationFrame(tick); };
      tick();
    });
    video.pause(); rec.stop();
    const blob = await done;
    return await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(new Error('read')); r.readAsDataURL(blob); });
  } finally { URL.revokeObjectURL(url); video.removeAttribute('src'); video.load(); }
}

/** Grab one frame of a video file at `time` seconds as a JPEG data URL. */
export function frameAt(video: HTMLVideoElement, time: number): Promise<string | undefined> {
  return new Promise(resolve => {
    const draw = () => {
      try {
        const c = document.createElement('canvas'); c.width = 720; c.height = Math.round(720 * video.videoHeight / Math.max(1, video.videoWidth));
        c.getContext('2d')?.drawImage(video, 0, 0, c.width, c.height); resolve(c.toDataURL('image/jpeg', .8));
      } catch { resolve(undefined); }
    };
    if (Math.abs(video.currentTime - time) < 0.05) { draw(); return; }
    video.onseeked = () => { video.onseeked = null; draw(); }; video.currentTime = time;
  });
}
