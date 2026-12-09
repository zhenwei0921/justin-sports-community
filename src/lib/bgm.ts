/**
 * Built-in sports BGM library. Tracks are synthesised in the browser from a small recipe (no audio files to ship or license),
 * rendered to WAV on demand: a 12 s preview, or a 40 s loopable clip when chosen.
 */
export type BgmMood = 'burst' | 'run' | 'ball' | 'stretch';
export type BgmTrack = { id: string; name: [string, string]; mood: BgmMood; bpm: number; root: number; minor: boolean; seed: number };

export const bgmMoods: Record<BgmMood, [string, string]> = { burst: ['Power burst', '高燃爆发'], run: ['Running 140–170 BPM', '跑步节奏'], ball: ['Fresh ball sports', '清爽球类'], stretch: ['Calm stretch', '舒缓拉伸'] };
export const bgmTracks: BgmTrack[] = [
  { id: 'burst-1', name: ['Ignite', '点燃'], mood: 'burst', bpm: 128, root: 45, minor: true, seed: 1 },
  { id: 'burst-2', name: ['Final Set', '最后一组'], mood: 'burst', bpm: 132, root: 43, minor: true, seed: 2 },
  { id: 'burst-3', name: ['Iron Pulse', '铁血脉冲'], mood: 'burst', bpm: 138, root: 40, minor: true, seed: 3 },
  { id: 'burst-4', name: ['Overdrive', '超载'], mood: 'burst', bpm: 145, root: 38, minor: true, seed: 4 },
  { id: 'run-1', name: ['Steady 140', '稳步 140'], mood: 'run', bpm: 140, root: 45, minor: true, seed: 5 },
  { id: 'run-2', name: ['Tempo 148', '配速 148'], mood: 'run', bpm: 148, root: 47, minor: true, seed: 6 },
  { id: 'run-3', name: ['Stride 156', '步频 156'], mood: 'run', bpm: 156, root: 48, minor: false, seed: 7 },
  { id: 'run-4', name: ['Kick 164', '冲刺 164'], mood: 'run', bpm: 164, root: 50, minor: true, seed: 8 },
  { id: 'run-5', name: ['Top Gear 170', '顶挡 170'], mood: 'run', bpm: 170, root: 52, minor: false, seed: 9 },
  { id: 'ball-1', name: ['Court Breeze', '球场微风'], mood: 'ball', bpm: 112, root: 48, minor: false, seed: 10 },
  { id: 'ball-2', name: ['Rally', '回合'], mood: 'ball', bpm: 118, root: 50, minor: false, seed: 11 },
  { id: 'ball-3', name: ['Smash Day', '扣杀日'], mood: 'ball', bpm: 124, root: 52, minor: false, seed: 12 },
  { id: 'ball-4', name: ['Net Play', '网前'], mood: 'ball', bpm: 128, root: 53, minor: false, seed: 13 },
  { id: 'stretch-1', name: ['Cool Down', '放松'], mood: 'stretch', bpm: 70, root: 45, minor: false, seed: 14 },
  { id: 'stretch-2', name: ['Deep Breath', '深呼吸'], mood: 'stretch', bpm: 76, root: 43, minor: true, seed: 15 },
  { id: 'stretch-3', name: ['Sunrise Yoga', '晨间瑜伽'], mood: 'stretch', bpm: 82, root: 48, minor: false, seed: 16 },
];

const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);
const MINOR = [0, 2, 3, 5, 7, 8, 10]; const MAJOR = [0, 2, 4, 5, 7, 9, 11];
// chord roots as scale degrees; minor: i VI III VII, major: I V vi IV
const PROGRESSION = { minor: [0, 5, 2, 6], major: [0, 4, 5, 3] };

export function renderTrack(track: BgmTrack, seconds: number, rate = 22050): Float32Array {
  const out = new Float32Array(Math.floor(seconds * rate));
  const beat = 60 / track.bpm; const scale = track.minor ? MINOR : MAJOR; const prog = PROGRESSION[track.minor ? 'minor' : 'major'];
  let rng = track.seed * 9301 + 49297; const noise = () => { rng = (rng * 9301 + 49297) % 233280; return rng / 116640 - 1; };
  const note = (start: number, dur: number, freq: number, vol: number, wave: 'sine' | 'saw' | 'square', attack: number, decay: number) => {
    const s0 = Math.floor(start * rate); const n = Math.min(Math.floor(dur * rate), out.length - s0); let phase = 0;
    for (let i = 0; i < n; i++) {
      const t = i / rate; phase += freq / rate; const p = phase % 1;
      const w = wave === 'sine' ? Math.sin(2 * Math.PI * p) : wave === 'saw' ? 2 * p - 1 : p < 0.5 ? 1 : -1;
      const env = Math.min(1, t / attack) * Math.exp(-t * decay) * Math.min(1, (dur - t) / 0.02);
      out[s0 + i] = (out[s0 + i] ?? 0) + w * env * vol;
    }
  };
  const kick = (start: number) => { const s0 = Math.floor(start * rate); const n = Math.min(Math.floor(0.22 * rate), out.length - s0); let ph = 0; for (let i = 0; i < n; i++) { const t = i / rate; ph += (45 + 90 * Math.exp(-t * 28)) / rate; out[s0 + i] = (out[s0 + i] ?? 0) + Math.sin(2 * Math.PI * ph) * Math.exp(-t * 14) * 0.9; } };
  const hit = (start: number, len: number, vol: number, decay: number) => { const s0 = Math.floor(start * rate); const n = Math.min(Math.floor(len * rate), out.length - s0); for (let i = 0; i < n; i++) out[s0 + i] = (out[s0 + i] ?? 0) + noise() * Math.exp(-(i / rate) * decay) * vol; };
  const drums = track.mood !== 'stretch'; const bar = beat * 4; const bars = Math.ceil(seconds / bar);
  for (let b = 0; b < bars; b++) {
    const t0 = b * bar; const degree = prog[b % 4] ?? 0; const root = track.root + (scale[degree] ?? 0);
    const third = root + (scale[(degree + 2) % 7] ?? 0) - (scale[degree] ?? 0) + ((degree + 2) >= 7 ? 12 : 0); const fifth = root + 7;
    if (track.mood === 'stretch') { for (const [k, m] of [[0, root], [1, third], [2, fifth]] as const) note(t0, bar, midi(m + 12 * (k === 0 ? 0 : 0)), 0.16, 'sine', 0.6, 0.15); note(t0 + beat * 2, beat * 2, midi(fifth + 12 + (b % 2) * 2), 0.08, 'sine', 0.3, 1.2); continue; }
    for (let q = 0; q < 4; q++) {
      const tq = t0 + q * beat;
      if (track.mood === 'ball' ? q % 2 === 0 : true) kick(tq);
      if (q === 1 || q === 3) hit(tq, 0.16, track.mood === 'ball' ? 0.22 : 0.4, 24);
      for (let e = 0; e < 2; e++) hit(tq + e * beat / 2, 0.04, 0.12, 120);
      note(tq, beat * 0.9, midi(root - 12), track.mood === 'ball' ? 0.18 : 0.3, track.mood === 'burst' ? 'saw' : 'sine', 0.01, 3);
      const arp = [root, third, fifth, third + 12];
      for (let e = 0; e < 2; e++) note(tq + e * beat / 2, beat * 0.45, midi((arp[(q * 2 + e) % 4] ?? root) + 12), track.mood === 'burst' ? 0.1 : 0.12, track.mood === 'ball' ? 'sine' : 'square', 0.005, 5);
    }
  }
  let peak = 0; for (const v of out) peak = Math.max(peak, Math.abs(v));
  const gain = peak > 0 ? 0.85 / peak : 1; const fade = Math.floor(0.05 * rate);
  for (let i = 0; i < out.length; i++) { const edge = Math.min(1, i / fade, (out.length - i) / fade); out[i] = (out[i] ?? 0) * gain * edge; }
  return out;
}

export function encodeWav(samples: Float32Array, rate = 22050): Blob {
  const buf = new ArrayBuffer(44 + samples.length * 2); const v = new DataView(buf);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); str(8, 'WAVE'); str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i] ?? 0)) * 32767, true);
  return new Blob([buf], { type: 'audio/wav' });
}
export const renderTrackWav = (track: BgmTrack, seconds: number) => encodeWav(renderTrack(track, seconds));
