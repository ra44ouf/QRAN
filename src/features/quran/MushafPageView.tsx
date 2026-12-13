import { useState } from "react";
import type { Ayah } from "../../lib/types";

export function MushafPageView({
  ayat,
  fontSizePx,
  surahName,
  isBookmarked,
  onToggleBookmark,
  onSetReturnPosition,
}: {
  ayat: Ayah[];
  fontSizePx: number;
  surahName: string;
  isBookmarked?: (ayah: number) => boolean;
  onToggleBookmark?: (ayah: number) => void;
  onSetReturnPosition?: (ayah: number) => void;
}) {
  const [activeMenuAyah, setActiveMenuAyah] = useState<number | null>(null);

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
        {ayat.map((ayah) => {
          const bookmarked = isBookmarked?.(ayah.ayah) ?? false;
          const digits = ayah.ayah.toLocaleString("ar-EG");
          return (
            <span key={ayah.ayah} id={`ayah-${ayah.ayah}`} className="quran-ayah">
              {ayah.text}
              <span className="quran-ayah-action-wrap">
                <button
                  type="button"
                  className={`quran-ayah-end ${bookmarked ? "is-bookmarked" : ""}`}
                  aria-label={`خيارات الآية ${digits}`}
                  aria-haspopup="menu"
                  aria-expanded={activeMenuAyah === ayah.ayah}
                  onClick={(event) => {
                    event.stopPropagation();
                    setActiveMenuAyah((current) => current === ayah.ayah ? null : ayah.ayah);
                  }}
                >
                  {"\u06DD"}{digits}
                </button>
                {activeMenuAyah === ayah.ayah && (
                  <span className="quran-ayah-menu" role="menu" aria-label={`خيارات الآية ${digits}`}>
                    {onSetReturnPosition && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onSetReturnPosition(ayah.ayah);
                          setActiveMenuAyah(null);
                        }}
                      >
                        اجعلها موضع الرجوع
                      </button>
                    )}
                    {onToggleBookmark && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onToggleBookmark(ayah.ayah);
                          setActiveMenuAyah(null);
                        }}
                      >
                        {bookmarked ? "إزالة من المحفوظات" : "حفظ الآية"}
                      </button>
                    )}
                    <button type="button" role="menuitem" onClick={() => setActiveMenuAyah(null)}>
                      إغلاق
                    </button>
                  </span>
                )}
              </span>
              {" "}
            </span>
          );
        })}
      </div>
    </article>
  );
}
