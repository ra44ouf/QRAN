import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, TransitionEvent as ReactTransitionEvent } from "react";
import { MushafPageView } from "./MushafPageView";
import type { MushafSurahPage } from "../../lib/mushafPages";

type FlipDirection = -1 | 1;

export function MushafPageTurner({
  pages,
  pageIndex,
  onPageChange,
  fontSizePx,
  surahName,
  isBookmarked,
  onToggleBookmark,
}: {
  pages: MushafSurahPage[];
  pageIndex: number;
  onPageChange: (index: number) => void;
  fontSizePx: number;
  surahName: string;
  isBookmarked: (ayah: number) => boolean;
  onToggleBookmark: (ayah: number) => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const startXRef = useRef(0);
  const lastXRef = useRef(0);
  const draggingRef = useRef(false);
  const animatingRef = useRef(false);
  const directionRef = useRef<FlipDirection | null>(null);
  const [underlayIndex, setUnderlayIndex] = useState<number | null>(null);
  const [isSettling, setIsSettling] = useState(false);

  const resetSheet = () => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    sheet.style.transition = "none";
    sheet.style.transform = "translate3d(0,0,0) rotateY(0deg)";
    sheet.style.transformOrigin = "center center";
    sheet.style.boxShadow = "none";
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (animatingRef.current || !event.isPrimary) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    draggingRef.current = true;
    startXRef.current = event.clientX;
    lastXRef.current = event.clientX;
    directionRef.current = null;
    setUnderlayIndex(null);
    setIsSettling(false);
    const sheet = sheetRef.current;
    if (sheet) {
      sheet.style.transition = "none";
      sheet.style.transform = "translate3d(0,0,0) rotateY(0deg)";
    }
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || !sheetRef.current || !stageRef.current) return;
    const width = Math.max(1, stageRef.current.clientWidth);
    const rawDelta = event.clientX - startXRef.current;
    const direction: FlipDirection = rawDelta < 0 ? 1 : -1;
    const canFlip = direction === 1 ? pageIndex < pages.length - 1 : pageIndex > 0;
    lastXRef.current = event.clientX;
    if (!canFlip) {
      directionRef.current = null;
      setUnderlayIndex(null);
      const resistedDelta = Math.max(-width * 0.22, Math.min(width * 0.22, rawDelta * 0.22));
      sheetRef.current.style.transform = `translate3d(${resistedDelta}px,0,0) rotateY(0deg)`;
      sheetRef.current.style.boxShadow = "none";
      return;
    }

    if (directionRef.current !== direction) {
      directionRef.current = direction;
      setUnderlayIndex(pageIndex + direction);
    }

    const delta = Math.max(-width, Math.min(width, rawDelta));
    const progress = Math.min(1, Math.abs(delta) / width);
    const rotate = (direction === 1 ? 1 : -1) * progress * 12;
    const sheet = sheetRef.current;
    sheet.style.transformOrigin = direction === 1 ? "right center" : "left center";
    sheet.style.transform = `translate3d(${delta}px,0,0) rotateY(${rotate}deg)`;
    sheet.style.boxShadow = ` ${direction === 1 ? 1 : -1}px 0 ${Math.round(24 * progress)}px rgba(35,55,75,${0.18 * progress})`;
  };

  const settle = (complete: boolean, direction: FlipDirection | null) => {
    const sheet = sheetRef.current;
    if (!sheet || !stageRef.current) return;
    draggingRef.current = false;
    const width = Math.max(1, stageRef.current.clientWidth);
    if (complete && direction !== null) {
      animatingRef.current = true;
      directionRef.current = direction;
      setIsSettling(true);
      sheet.style.transition = "transform 260ms cubic-bezier(.22,.72,.18,1), box-shadow 260ms ease";
      const target = direction === 1 ? -width * 1.04 : width * 1.04;
      const rotate = direction === 1 ? 12 : -12;
      sheet.style.transformOrigin = direction === 1 ? "right center" : "left center";
      sheet.style.transform = `translate3d(${target}px,0,0) rotateY(${rotate}deg)`;
      sheet.style.boxShadow = ` ${direction === 1 ? 1 : -1}px 0 24px rgba(35,55,75,.18)`;
    } else {
      setIsSettling(true);
      sheet.style.transition = "transform 220ms cubic-bezier(.2,.7,.2,1), box-shadow 220ms ease";
      sheet.style.transform = "translate3d(0,0,0) rotateY(0deg)";
      sheet.style.boxShadow = "none";
    }
  };

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    lastXRef.current = event.clientX;
    const width = Math.max(1, stageRef.current?.clientWidth ?? 1);
    const delta = lastXRef.current - startXRef.current;
    const direction = delta < 0 ? 1 : -1;
    const threshold = Math.max(48, width * 0.16);
    const canFlip = direction === 1 ? pageIndex < pages.length - 1 : pageIndex > 0;
    settle(Math.abs(delta) >= threshold && canFlip, direction);
  };

  const onTransitionEnd = (event: ReactTransitionEvent<HTMLDivElement>) => {
    if (event.target !== sheetRef.current || event.propertyName !== "transform") return;
    if (animatingRef.current && directionRef.current !== null) {
      const next = Math.max(0, Math.min(pages.length - 1, pageIndex + directionRef.current));
      animatingRef.current = false;
      onPageChange(next);
    }
    directionRef.current = null;
    setUnderlayIndex(null);
    setIsSettling(false);
    resetSheet();
  };

  const onPointerCancel = () => {
    if (!draggingRef.current) return;
    settle(false, null);
  };

  const underlay = underlayIndex === null ? null : pages[underlayIndex];

  return (
    <div
      ref={stageRef}
      className="mushaf-flip-stage"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onLostPointerCapture={onPointerCancel}
      role="group"
      aria-label={`صفحة المصحف رقم ${pages[pageIndex]?.pageNumber ?? ""}`}
    >
      {underlay && (
        <div className="mushaf-page-underlay" aria-hidden="true">
          <MushafPageView ayat={underlay.ayat} fontSizePx={fontSizePx} surahName={surahName} />
        </div>
      )}
      <div
        ref={sheetRef}
        className={`mushaf-page-sheet ${isSettling ? "is-settling" : ""}`}
        onTransitionEnd={onTransitionEnd}
      >
        <MushafPageView
          ayat={pages[pageIndex]!.ayat}
          fontSizePx={fontSizePx}
          surahName={surahName}
          isBookmarked={isBookmarked}
          onToggleBookmark={onToggleBookmark}
        />
      </div>
    </div>
  );
}
