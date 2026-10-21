export function readMedia(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Unreadable media'));
    reader.onerror = () => reject(new Error('Unreadable media'));
    reader.readAsDataURL(file);
  });
}
export async function compressCommunityPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1280 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Image processing unavailable');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', .8);
  } finally { URL.revokeObjectURL(url); }
}
export async function textPostCover(text: string, category: string): Promise<string> {
  await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width = 900; canvas.height = 1100;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Image processing unavailable');
  const styles = getComputedStyle(document.documentElement);
  const primary = styles.getPropertyValue('--primary').trim();
  const background = styles.getPropertyValue('--background').trim();
  const foreground = styles.getPropertyValue('--foreground').trim();
  context.fillStyle = background; context.fillRect(0, 0, 900, 1100);
  context.fillStyle = primary; context.fillRect(60, 72, 60, 8);
  context.font = '600 28px "DM Sans", sans-serif'; context.fillText(category.toUpperCase(), 60, 132);
  let size = 64;
  const wrap = () => {
    context.font = `600 ${size}px "DM Sans", sans-serif`;
    const lines: string[] = []; let line = '';
    for (const character of text) {
      if (character === '\n' || context.measureText(line + character).width > 775) { lines.push(line); line = character === '\n' ? '' : character; }
      else line += character;
    }
    if (line) lines.push(line);
    return lines;
  };
  let lines = wrap();
  while (lines.length * size * 1.4 > 710 && size > 22) { size -= 2; lines = wrap(); }
  context.fillStyle = foreground;
  lines.forEach((line, i) => context.fillText(line, 60, 245 + i * size * 1.4));
  context.font = '600 30px "Barlow Condensed", sans-serif'; context.fillStyle = primary;
  context.fillText('JUSTIN SPORTS / COMMUNITY', 60, 1040);
  return canvas.toDataURL('image/png');
}
export function videoCover(file: File): Promise<string | undefined> {
  const url = URL.createObjectURL(file);
  return new Promise(resolve => {
    const video = document.createElement('video');
    let done = false;
    const finish = (result?: string) => { if (done) return; done = true; clearTimeout(timeout); URL.revokeObjectURL(url); video.removeAttribute('src'); video.load(); resolve(result); };
    const timeout = setTimeout(() => finish(), 10000);
    video.muted = true; video.preload = 'metadata';
    video.onerror = () => finish();
    video.onloadedmetadata = () => { if (!Number.isFinite(video.duration) || !video.videoWidth) { finish(); return; } video.currentTime = Math.min(.1, video.duration / 2); };
    video.onseeked = () => {
      try {
        const canvas = document.createElement('canvas'); canvas.width = 720; canvas.height = Math.round(720 * video.videoHeight / video.videoWidth);
        const context = canvas.getContext('2d'); if (!context) { finish(); return; }
        context.drawImage(video, 0, 0, canvas.width, canvas.height); finish(canvas.toDataURL('image/jpeg', .8));
      } catch { finish(); }
    };
    video.src = url;
  });
}