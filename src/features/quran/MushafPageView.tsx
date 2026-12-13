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
    <article className="mushaf-page-paper" dir="rtl" lang="ar">
      <header className="mushaf-page-heading">
        <span>{surahName ? `سورة ${surahName}` : "القرآن الكريم"}</span>
        <span>المدينة المنورة</span>
      </header>
      <div
        className="mushaf-page-text"
        style={{ fontSize: fontSizePx, fontFamily: "var(--font-quran)" }}
      >
        {ayat.map((ayah) => (
          <span key={ayah.ayah} id={`ayah-${ayah.ayah}`} className="mushaf-ayah">
            {ayah.text}
            {onToggleBookmark ? (
              <button
                type="button"
                className={`mushaf-ayah-marker ${isBookmarked?.(ayah.ayah) ? "is-bookmarked" : ""}`}
                aria-label={isBookmarked?.(ayah.ayah) ? `إزالة علامة الآية ${ayah.ayah}` : `حفظ الآية ${ayah.ayah}`}
                onClick={(event) => {
                  event.stopPropagation();
                  onToggleBookmark(ayah.ayah);
                }}
              >
                ۞<span>{ayah.ayah.toLocaleString("ar-EG")}</span>
              </button>
            ) : (
              <span className="mushaf-ayah-marker" aria-label={`الآية ${ayah.ayah}`}>
                ۞<span>{ayah.ayah.toLocaleString("ar-EG")}</span>
              </span>
            )}
            {" "}
          </span>
        ))}
      </div>
      <footer className="mushaf-page-footer">۞</footer>
    </article>
  );
}
