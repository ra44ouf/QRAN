import type { Ayah } from "../../lib/types";

export function MushafPageView({
  ayat,
  fontSizePx,
  surahName,
}: {
  ayat: Ayah[];
  fontSizePx: number;
  surahName: string;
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
        style={{
          fontSize: `clamp(24px, ${fontSizePx}px, 48px)`,
          fontFamily: "var(--font-quran)",
          fontFeatureSettings: '"liga" 1, "calt" 1',
        }}
      >
        {ayat.map((ayah) => {
          const digits = ayah.ayah.toLocaleString("ar-EG");
          return (
            <span key={ayah.ayah} id={`ayah-${ayah.ayah}`} className="quran-ayah">
              {ayah.text.trimEnd()}{" ۝"}{digits}{" "}
            </span>
          );
        })}
      </div>
    </article>
  );
}
