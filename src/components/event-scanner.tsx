import { useEffect, useRef, useState, type FormEvent } from 'react';
import jsQR from 'jsqr';
import { CameraOff, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

export type ScanResult = { ok: boolean; message: string };

/** Buzz and a short tone so the host can keep their eyes on the queue, not the screen. */
function feedback(ok: boolean) {
  try { navigator.vibrate?.(ok ? 90 : [60, 70, 60]); } catch { /* not supported */ }
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const audio = new Ctx(); const osc = audio.createOscillator(); const gain = audio.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(ok ? 880 : 220, audio.currentTime);
    if (ok) osc.frequency.setValueAtTime(1320, audio.currentTime + 0.09);
    gain.gain.setValueAtTime(0.18, audio.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.28);
    osc.connect(gain).connect(audio.destination); osc.start(); osc.stop(audio.currentTime + 0.3);
    osc.onended = () => void audio.close();
  } catch { /* sound is optional */ }
}

/** Door check-in for the host: point the camera at a ticket QR, or type the ticket number. */
export function EventScanner({ open, onOpenChange, zh, checked, total, onCode }: { open: boolean; onOpenChange: (v: boolean) => void; zh: boolean; checked: number; total: number; onCode: (text: string) => Promise<ScanResult> }) {
  const t = (en: string, ch: string) => zh ? ch : en;
  const video = useRef<HTMLVideoElement>(null);
  const [camera, setCamera] = useState<'starting' | 'on' | 'off'>('starting');
  const [manual, setManual] = useState('');
  const [result, setResult] = useState<(ScanResult & { at: number }) | null>(null);
  const [working, setWorking] = useState(false);
  const busy = useRef(false); const seen = useRef({ text: '', at: 0 });
  const submitCode = useRef(onCode); submitCode.current = onCode;
  const handle = useRef(async (text: string) => {
    if (busy.current) return false;
    busy.current = true; setWorking(true);
    try { const r = await submitCode.current(text); feedback(r.ok); setResult({ ...r, at: Date.now() }); return r.ok; }
    finally { busy.current = false; setWorking(false); }
  });

  useEffect(() => {
    if (!open) return;
    setResult(null); setCamera('starting');
    let stream: MediaStream | null = null; let frame = 0; let stopped = false; let lastTick = 0;
    const canvas = document.createElement('canvas'); const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const tick = (ts: number) => {
      if (stopped) return;
      frame = requestAnimationFrame(tick);
      const v = video.current;
      if (!v || !ctx || v.readyState < 2 || !v.videoWidth || ts - lastTick < 180 || busy.current) return;
      lastTick = ts;
      const scale = Math.min(1, 640 / v.videoWidth);
      canvas.width = Math.round(v.videoWidth * scale); canvas.height = Math.round(v.videoHeight * scale);
      ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
      // The same ticket held in front of the camera is read once, not on every frame.
      if (!code?.data || (code.data === seen.current.text && Date.now() - seen.current.at < 3500)) return;
      seen.current = { text: code.data, at: Date.now() };
      void handle.current(code.data);
    };
    if (!navigator.mediaDevices?.getUserMedia) { setCamera('off'); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }).then(s => {
      if (stopped) { s.getTracks().forEach(x => x.stop()); return; }
      stream = s;
      if (video.current) { video.current.srcObject = s; void video.current.play().catch(() => undefined); }
      setCamera('on'); frame = requestAnimationFrame(tick);
    }).catch(() => setCamera('off'));
    return () => { stopped = true; cancelAnimationFrame(frame); stream?.getTracks().forEach(x => x.stop()); };
  }, [open]);

  async function typed(e: FormEvent) {
    e.preventDefault();
    if (!manual.trim()) return;
    if (await handle.current(manual)) setManual('');
  }

  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="ev-scanner">
    <DialogTitle>{t('Check-in board', '扫码核销')}</DialogTitle>
    <DialogDescription>{t('Scan a ticket QR code, or type the ticket number.', '扫描电子票二维码，或手动输入票号。')}</DialogDescription>
    <p className="ev-scanner-count" role="status"><strong>{checked}</strong> / {total} {t('checked in', '已签到')}</p>
    <div className="ev-scanner-view">
      <video ref={video} playsInline muted aria-label={t('Camera', '摄像头')} />
      {camera !== 'on' && <div className="ev-scanner-off">{camera === 'starting' ? <p>{t('Starting camera…', '正在打开摄像头…')}</p> : <><CameraOff size={28} /><p>{t('Camera is unavailable. Allow camera access, or type the ticket number below.', '无法使用摄像头。请允许摄像头权限，或在下方输入票号。')}</p></>}</div>}
      {camera === 'on' && <i className="ev-scanner-frame" aria-hidden="true" />}
      {result && <div key={result.at} className={`ev-scanner-result ${result.ok ? 'is-ok' : 'is-bad'}`} role="alert">{result.ok ? <CheckCircle2 size={56} /> : <XCircle size={56} />}<strong>{result.message}</strong></div>}
    </div>
    <form onSubmit={e => void typed(e)} className="ev-scanner-manual">
      <Input value={manual} onChange={e => setManual(e.target.value)} maxLength={40} autoCapitalize="characters" autoComplete="off" aria-label={t('Ticket number', '票号')} placeholder={t('Ticket no. or its last 4 characters', '票号或末 4 位')} />
      <Button type="submit" variant="sport" disabled={working || !manual.trim()}>{t('Check in', '核销')}</Button>
    </form>
  </DialogContent></Dialog>;
}
