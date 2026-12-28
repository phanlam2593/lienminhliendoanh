import { useEffect, useRef, type PointerEvent } from "react";

// Only the pointer that started dragging this card may commit a gesture.
export function useCardPointer(start: (e: PointerEvent) => void, move: (e: PointerEvent) => void,
  finish: (e: PointerEvent) => void, reset: () => void, cardId?: string) {
  const pointer = useRef<number | null>(null);
  useEffect(() => {
    if (pointer.current === null) return;
    pointer.current = null;
    reset();
  }, [cardId]); // eslint-disable-line react-hooks/exhaustive-deps
  const cancel = (e: PointerEvent) => {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    reset();
  };
  return {
    onPointerDown(e: PointerEvent) {
      if (pointer.current !== null || e.button !== 0 || e.isPrimary === false) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      pointer.current = e.pointerId;
      start(e);
    },
    onPointerMove(e: PointerEvent) {
      if (pointer.current === e.pointerId) move(e);
    },
    onPointerUp(e: PointerEvent) {
      if (pointer.current !== e.pointerId) return;
      pointer.current = null;
      finish(e);
    },
    onPointerCancel: cancel,
    onLostPointerCapture: cancel,
  };
}
