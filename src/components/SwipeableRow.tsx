import React, { useRef, useState } from 'react';

interface SwipeableRowProps {
  children: React.ReactNode;
  onDelete: () => void;
  deleteLabel?: string;
  disabled?: boolean;
}

const REVEAL_WIDTH = 84;

/**
 * Native-iOS style swipe-to-delete row supporting both touch and desktop pointer drags.
 * Swiping reveals a crisp red "Delete" action button that stays docked until tapped or closed.
 */
export const SwipeableRow: React.FC<SwipeableRowProps> = ({
  children,
  onDelete,
  deleteLabel = 'Delete',
  disabled = false,
}) => {
  const [offsetX, setOffsetX] = useState(0);
  const [dragging, setDragging] = useState(false);

  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const baseOffsetRef = useRef(0);
  const trackingRef = useRef<'idle' | 'horizontal' | 'vertical'>('idle');
  const didDragRef = useRef(false);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    const tag = (e.target as HTMLElement).tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    baseOffsetRef.current = offsetX;
    trackingRef.current = 'idle';
    didDragRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (trackingRef.current === 'vertical') return;

    const dx = e.clientX - startXRef.current;
    const dy = e.clientY - startYRef.current;

    if (trackingRef.current === 'idle') {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        trackingRef.current = 'vertical';
        return;
      }
      trackingRef.current = 'horizontal';
      setDragging(true);
      didDragRef.current = true;
      try {
        (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported
      }
    }

    if (trackingRef.current === 'horizontal') {
      const next = Math.max(-REVEAL_WIDTH - 24, Math.min(REVEAL_WIDTH + 24, baseOffsetRef.current + dx));
      setOffsetX(next);
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (trackingRef.current !== 'horizontal') {
      trackingRef.current = 'idle';
      return;
    }
    setDragging(false);
    trackingRef.current = 'idle';

    try {
      if ((e.currentTarget as HTMLDivElement).hasPointerCapture(e.pointerId)) {
        (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }

    if (offsetX <= -36) {
      setOffsetX(-REVEAL_WIDTH);
    } else if (offsetX >= 36) {
      setOffsetX(REVEAL_WIDTH);
    } else {
      setOffsetX(0);
    }
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (didDragRef.current) {
      e.stopPropagation();
      e.preventDefault();
      didDragRef.current = false;
    } else if (offsetX !== 0) {
      e.stopPropagation();
      e.preventDefault();
      setOffsetX(0);
    }
  };

  const showRightDelete = offsetX < -4;
  const showLeftDelete = offsetX > 4;

  return (
    <div className="relative overflow-hidden rounded-xl touch-pan-y select-none">
      {/* Left Delete Action (if swiped right) */}
      {showLeftDelete && (
        <button
          type="button"
          onClick={() => {
            setOffsetX(0);
            onDelete();
          }}
          style={{ width: `${REVEAL_WIDTH}px` }}
          className="absolute inset-y-0 left-0 bg-[#FF3B30] hover:bg-[#FF3B30]/90 text-white text-xs sm:text-sm font-bold flex items-center justify-center z-0 transition-opacity"
        >
          {deleteLabel}
        </button>
      )}

      {/* Right Delete Action (if swiped left) */}
      {showRightDelete && (
        <button
          type="button"
          onClick={() => {
            setOffsetX(0);
            onDelete();
          }}
          style={{ width: `${REVEAL_WIDTH}px` }}
          className="absolute inset-y-0 right-0 bg-[#FF3B30] hover:bg-[#FF3B30]/90 text-white text-xs sm:text-sm font-bold flex items-center justify-center z-0 transition-opacity"
        >
          {deleteLabel}
        </button>
      )}

      {/* Sliding Foreground Content */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onClickCapture={handleClickCapture}
        style={{
          transform: `translateX(${offsetX}px)`,
          transition: dragging ? 'none' : 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className="relative z-10"
      >
        {children}
      </div>
    </div>
  );
};
