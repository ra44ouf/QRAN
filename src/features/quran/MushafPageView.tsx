import type { Ayah } from "../../lib/types";

export function MushafPageView({
  ayat,
  fontSizePx,
  surahName,
  isBookmarked,
  onToggleBookmark,
}: {
  ayat: Ayah[];
  fontSizePx: number;
  surahName: string;
  isBookmarked?: (ayah: number) => boolean;
  onToggleBookmark?: (ayah: number) => void;
}) {
  return (
    <article className="quran-text-document" dir="rtl" lang="ar">
      <header className="quran-text-heading">
        <span className="quran-heading-rule" />
        <span>سورة {surahName}</span>
        <span className="quran-heading-rule" />
      </header>
      <div
        className="quran-text-flow"
        style={{ fontSize: `clamp(24px, ${fontSizePx}px, 48px)`, fontFamily: "var(--font-quran)" }}
      >
        {ayat.map((ayah) => (
          <span key={ayah.ayah} id={`ayah-${ayah.ayah}`} className="quran-ayah">
            {ayah.text}
            {onToggleBookmark ? (
              <button
                type="button"
                className={`quran-ayah-end ${isBookmarked?.(ayah.ayah) ? "is-bookmarked" : ""}`}
                aria-label={isBookmarked?.(ayah.ayah) ? `إزالة علامة الآية ${ayah.ayah}` : `حفظ الآية ${ayah.ayah}`}
                onClick={(event) => {
                  event.stopPropagation();
                  onToggleBookmark(ayah.ayah);
                }}
              >
                ۞<span>{ayah.ayah.toLocaleString("ar-EG")}</span>
              </button>
            ) : (
              <span className="quran-ayah-end" aria-label={`الآية ${ayah.ayah}`}>۞<span>{ayah.ayah.toLocaleString("ar-EG")}</span></span>
            )}
            {" "}
          </span>
        ))}
      </div>
      <footer className="quran-text-endmark" aria-hidden="true">۞</footer>
    </article>
  );
}
