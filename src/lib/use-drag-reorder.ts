import { useRef, useState } from 'react';

/** HTML5 drag-and-drop reorder for a row of items. Touch screens use the arrow buttons instead: a draggable photo would swallow the swipe that is meant to scroll the sheet. */
const canDrag = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
export function useDragReorder(onMove: (from: number, to: number) => void) {
  const from = useRef<number | null>(null); const [over, setOver] = useState<number | null>(null);
  return {
    over,
    props: (index: number) => ({
      draggable: canDrag(),
      onDragStart: (e: React.DragEvent) => { from.current = index; e.dataTransfer.effectAllowed = 'move'; },
      onDragOver: (e: React.DragEvent) => { if (from.current !== null) { e.preventDefault(); setOver(index); } },
      onDragLeave: () => setOver(o => (o === index ? null : o)),
      onDrop: (e: React.DragEvent) => { e.preventDefault(); if (from.current !== null) onMove(from.current, index); from.current = null; setOver(null); },
      onDragEnd: () => { from.current = null; setOver(null); },
    }),
  };
}
