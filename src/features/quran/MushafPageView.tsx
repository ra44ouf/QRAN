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
          // Keep the end-of-ayah sign and its Arabic-Indic number in one
          // uninterrupted text node so Uthmanic Hafs OpenType shaping can
          // form the ornamental verse-number ligature.
          const digits = String(ayah.ayah).replace(/[0-9]/g, (digit) =>
            String.fromCharCode(0x0660 + Number(digit)),
          );
          const verseText = `${ayah.text.trimEnd()} \u06DD${digits} `;
          return (
            <span
              key={ayah.ayah}
              id={`ayah-${ayah.ayah}`}
              className="quran-ayah"
              dir="rtl"
            >
              {verseText}
            </span>
          );
        })}
      </div>
    </article>
  );
}
