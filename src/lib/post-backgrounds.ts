/** Backgrounds a text-only post can use. 'photo' is the sport's own cover photo; the rest are colour washes. */
export const postBackgrounds = [
  { id: 'photo', en: 'Sport photo', zh: '运动实景', colors: ['#1f3d2b', '#0d1f16'] },
  { id: '0', en: 'Forest', zh: '森林', colors: ['#1f3d2b', '#0d1f16'] },
  { id: '1', en: 'Night blue', zh: '夜蓝', colors: ['#26346b', '#0f1633'] },
  { id: '2', en: 'Berry', zh: '莓红', colors: ['#6b2a3a', '#2a0f17'] },
  { id: '3', en: 'Amber', zh: '琥珀', colors: ['#6b4f1f', '#2a1d0a'] },
  { id: '4', en: 'Lagoon', zh: '湖青', colors: ['#1f5a6b', '#0a232a'] },
  { id: '5', en: 'Violet', zh: '紫罗兰', colors: ['#4a2a6b', '#1a0f2a'] },
] as const;
export type PostBackgroundId = typeof postBackgrounds[number]['id'];
export const isPostBackground = (id: string): id is PostBackgroundId => postBackgrounds.some(b => b.id === id);
/** Which wash an existing post without a chosen background gets: steady per sport, so a feed looks varied but never jumps. */
export const autoTone = (sport: string) => String([...sport].reduce((n, c) => n + c.charCodeAt(0), 0) % 6);
