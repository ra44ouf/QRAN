import type { Ayah } from "./types";
import type { MushafPageStart } from "./dataLoader";

export interface MushafSurahPage {
  pageNumber: number;
  ayat: Ayah[];
}

/**
 * Groups one surah's existing verified Uthmani ayat by the 604-page
 * Madinah Mushaf boundaries. Text is never reconstructed or modified.
 */
export function buildSurahMushafPages(
  surahId: number,
  ayat: Ayah[],
  pageStarts: MushafPageStart[],
): MushafSurahPage[] {
  if (ayat.length === 0 || pageStarts.length !== 604) return [];

  let firstPageIndex = -1;
  for (let i = 0; i < pageStarts.length; i += 1) {
    const entry = pageStarts[i]!;
    if (entry.sura < surahId || (entry.sura === surahId && entry.aya <= 1)) {
      firstPageIndex = i;
    } else if (entry.sura > surahId) {
      break;
    }
  }
  if (firstPageIndex < 0) return [];

  const result: MushafSurahPage[] = [];
  for (let i = firstPageIndex; i < pageStarts.length; i += 1) {
    const current = pageStarts[i]!;
    if (current.sura > surahId) break;

    const startAyah = current.sura === surahId ? current.aya : 1;
    const next = pageStarts[i + 1];
    const endAyah =
      next?.sura === surahId ? next.aya - 1 : ayat[ayat.length - 1]!.ayah;

    const pageAyat = ayat.filter((item) => item.ayah >= startAyah && item.ayah <= endAyah);
    if (pageAyat.length > 0) {
      result.push({ pageNumber: current.page, ayat: pageAyat });
    }
  }
  return result;
}
