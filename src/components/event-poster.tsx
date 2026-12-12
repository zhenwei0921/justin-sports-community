import { useEffect, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Download, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

export type PosterInfo = { title: string; tags: string; when: string; venue: string; host: string; fee: string; image: string; url: string };
const W = 1080;
const SLOGAN = 'YOUR SPORT. YOUR PEOPLE.';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise(done => {
    if (!src) { done(null); return; }
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => done(img); img.onerror = () => done(null); img.src = src;
  });
}
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number, lines: number): string[] {
  const out: string[] = []; let line = '';
  // Split on spaces where there are any; otherwise (Chinese titles) break between characters.
  const parts = text.includes(' ') ? text.split(/(\s+)/) : [...text];
  for (const part of parts) {
    if (ctx.measureText(line + part).width > max && line.trim()) { out.push(line.trim()); line = part.trimStart(); } else line += part;
  }
  if (line.trim()) out.push(line.trim());
  if (out.length > lines) { const kept = out.slice(0, lines); kept[lines - 1] = `${(kept[lines - 1] ?? '').slice(0, -1)}…`; return kept; }
  return out;
}

/** Paints the share poster. Returns null only when the browser cannot export a canvas at all. */
async function drawPoster(info: PosterInfo, H: number, qr: HTMLCanvasElement | null, useImage: boolean): Promise<Blob | null> {
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d'); if (!ctx) return null;
  const css = getComputedStyle(document.documentElement);
  const lime = css.getPropertyValue('--primary').trim() || '#c6ff3d';
  const font = getComputedStyle(document.body).fontFamily || 'sans-serif';
  const dark = '#101216';
  ctx.fillStyle = dark; ctx.fillRect(0, 0, W, H);
  const coverH = Math.round(H * 0.5);
  const img = useImage ? await loadImage(info.image) : null;
  if (img) {
    const scale = Math.max(W / img.width, coverH / img.height);
    ctx.drawImage(img, (W - img.width * scale) / 2, (coverH - img.height * scale) / 2, img.width * scale, img.height * scale);
  } else {
    const g = ctx.createLinearGradient(0, 0, W, coverH); g.addColorStop(0, '#1d222b'); g.addColorStop(1, '#0c0e12');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, coverH);
  }
  const shade = ctx.createLinearGradient(0, 0, 0, coverH);
  shade.addColorStop(0, 'rgba(16,18,22,.55)'); shade.addColorStop(0.45, 'rgba(16,18,22,.25)'); shade.addColorStop(1, dark);
  ctx.fillStyle = shade; ctx.fillRect(0, 0, W, coverH + 2);

  const pad = 72; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = lime; ctx.font = `900 44px ${font}`; ctx.fillText('JUSTIN SPORTS', pad, 110);
  ctx.fillRect(pad, 130, 96, 8);

  let y = coverH - 40;
  ctx.fillStyle = lime; ctx.font = `800 34px ${font}`; ctx.fillText(info.tags.toUpperCase(), pad, y);
  y += 88; ctx.fillStyle = '#ffffff'; ctx.font = `900 80px ${font}`;
  for (const line of wrap(ctx, info.title, W - pad * 2, 3)) { ctx.fillText(line, pad, y); y += 92; }
  y += 18;
  const rows: [string, string][] = [['WHEN', info.when], ['WHERE', info.venue], ['HOST', info.host], ['FEE', info.fee]];
  for (const [label, value] of rows) {
    if (!value) continue;
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = `700 26px ${font}`; ctx.fillText(label, pad, y);
    ctx.fillStyle = '#ffffff'; ctx.font = `600 40px ${font}`;
    const line = wrap(ctx, value, W - pad * 2 - 150, 1)[0] ?? '';
    ctx.fillText(line, pad + 150, y + 4); y += 74;
  }

  const box = 264; const bx = pad; const by = H - pad - box;
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(bx, by, box, box, 24); ctx.fill();
  if (qr) ctx.drawImage(qr, bx + 16, by + 16, box - 32, box - 32);
  ctx.fillStyle = '#ffffff'; ctx.font = `800 40px ${font}`; ctx.fillText('Scan to join', bx + box + 40, by + 92);
  ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.font = `600 28px ${font}`; ctx.fillText('justin-sports-community.lovable.app', bx + box + 40, by + 140);
  ctx.fillStyle = lime; ctx.font = `900 38px ${font}`; ctx.fillText(SLOGAN, bx + box + 40, by + box - 20);

  try { return await new Promise<Blob | null>(done => canvas.toBlob(done, 'image/png')); }
  catch { return useImage ? drawPoster(info, H, qr, false) : null; } // A cover the browser may not export: repaint without it.
}

/** Share poster for an event: a tall image with the cover, the key facts and a QR code back to the event page. */
export function EventPoster({ open, onOpenChange, zh, info }: { open: boolean; onOpenChange: (v: boolean) => void; zh: boolean; info: PosterInfo }) {
  const t = (en: string, ch: string) => zh ? ch : en;
  const [tall, setTall] = useState(true);
  const [src, setSrc] = useState(''); const [failed, setFailed] = useState(false);
  const blob = useRef<Blob | null>(null); const qrBox = useRef<HTMLDivElement>(null);
  const key = JSON.stringify(info);
  useEffect(() => {
    if (!open) return;
    let dead = false; let url = '';
    setSrc(''); setFailed(false); blob.current = null;
    void drawPoster(JSON.parse(key) as PosterInfo, tall ? 1920 : 1440, qrBox.current?.querySelector('canvas') ?? null, true).then(b => {
      if (dead) return;
      if (!b) { setFailed(true); return; }
      blob.current = b; url = URL.createObjectURL(b); setSrc(url);
    }).catch(() => { if (!dead) setFailed(true); });
    return () => { dead = true; if (url) URL.revokeObjectURL(url); };
  }, [open, tall, key]);

  async function share() {
    const b = blob.current; if (!b) return;
    const file = new File([b], 'justin-sports-event.png', { type: 'image/png' });
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: info.title }); return; }
      if (navigator.share) await navigator.share({ title: info.title, url: info.url });
    } catch { /* the share sheet was closed */ }
  }

  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="ev-poster">
    <DialogTitle>{t('Share poster', '分享海报')}</DialogTitle>
    <DialogDescription>{t('Press and hold the image to save it to your photos.', '长按图片即可保存到相册。')}</DialogDescription>
    <div className="ev-poster-ratio" role="group" aria-label={t('Poster shape', '海报比例')}>
      <button type="button" aria-pressed={tall} onClick={() => setTall(true)}>9:16</button>
      <button type="button" aria-pressed={!tall} onClick={() => setTall(false)}>3:4</button>
    </div>
    <div className="ev-poster-view">{src ? <img src={src} alt={t(`Poster for ${info.title}`, `${info.title} 海报`)} /> : <p className="text-muted-foreground text-sm">{failed ? t('The poster could not be created on this device.', '此设备无法生成海报。') : t('Creating poster…', '正在生成海报…')}</p>}</div>
    <div className="ev-poster-actions">
      <Button asChild={!!src} variant="outline" disabled={!src}>{src ? <a href={src} download="justin-sports-event.png"><Download />{t('Save image', '保存图片')}</a> : <span><Download />{t('Save image', '保存图片')}</span>}</Button>
      <Button variant="sport" disabled={!src} onClick={() => void share()}><Share2 />{t('Share', '分享')}</Button>
    </div>
    <div ref={qrBox} hidden><QRCodeCanvas value={info.url} size={464} marginSize={0} /></div>
  </DialogContent></Dialog>;
}
