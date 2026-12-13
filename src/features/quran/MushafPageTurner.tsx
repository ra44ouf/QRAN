import { useRef } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { MushafPageView } from "./MushafPageView";
import type { MushafSurahPage } from "../../lib/mushafPages";

export function MushafPageTurner({
  pages,
  pageIndex,
  onPageChange,
  onBoundary,
  fontSizePx,
  surahName,
  isBookmarked,
  onToggleBookmark,
}: {
  pages: MushafSurahPage[];
  pageIndex: number;
  onPageChange: (index: number) => void;
  onBoundary: (direction: -1 | 1) => void;
  fontSizePx: number;
  surahName: string;
  isBookmarked: (ayah: number) => boolean;
  onToggleBookmark: (ayah: number) => void;
}) {
  const startX = useRef<number | null>(null);
  const startY = useRef<number | null>(null);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    if ((event.target as HTMLElement).closest("button")) return;
    startX.current = event.clientX;
    startY.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (startX.current === null || startY.current === null) return;
    const deltaX = event.clientX - startX.current;
    const deltaY = event.clientY - startY.current;
    startX.current = null;
    startY.current = null;

    // Ignore vertical gestures and short accidental movements.
    if (Math.abs(deltaX) < 55 || Math.abs(deltaX) < Math.abs(deltaY) * 1.25) return;

    // Finger moving right goes to the previous page; moving left goes to next.
    const direction = deltaX < 0 ? 1 : -1;
    const nextIndex = pageIndex + direction;
    if (nextIndex < 0 || nextIndex >= pages.length) {
      onBoundary(direction);
      return;
    }
    onPageChange(nextIndex);
  };

  const cancelGesture = () => {
    startX.current = null;
    startY.current = null;
  };

  return (
    <div
      className="mushaf-flip-stage"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={cancelGesture}
      onLostPointerCapture={cancelGesture}
      role="group"
      aria-label={`صفحة المصحف رقم ${pages[pageIndex]?.pageNumber ?? ""}`}
    >
      <MushafPageView
        ayat={pages[pageIndex]!.ayat}
        fontSizePx={fontSizePx}
        surahName={surahName}
        isBookmarked={isBookmarked}
        onToggleBookmark={onToggleBookmark}
      />
    </div>
  );
}
