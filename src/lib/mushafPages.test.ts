import { describe, expect, it } from "vitest";
import { buildSurahMushafPages } from "./mushafPages";
import type { Ayah } from "./types";
import type { MushafPageStart } from "./dataLoader";

const starts: MushafPageStart[] = Array.from({ length: 604 }, (_, i) => ({
  page: i + 1,
  sura: i < 2 ? 2 : 3,
  aya: i === 0 ? 1 : i === 1 ? 6 : 1,
}));
starts[0] = { page: 1, sura: 1, aya: 1 };
starts[1] = { page: 2, sura: 2, aya: 1 };
starts[2] = { page: 3, sura: 2, aya: 6 };
starts[3] = { page: 4, sura: 2, aya: 17 };
starts[4] = { page: 5, sura: 3, aya: 1 };

const ayat: Ayah[] = Array.from({ length: 20 }, (_, i) => ({
  surah: 2, ayah: i + 1, text: `آية ${i + 1}`,
}));

describe("buildSurahMushafPages", () => {
  it("uses the 604-page Madinah boundaries instead of fixed ayah chunks", () => {
    const pages = buildSurahMushafPages(2, ayat, starts);
    expect(pages.map((page) => page.pageNumber)).toEqual([2, 3, 4]);
    expect(pages.map((page) => [page.ayat[0]?.ayah, page.ayat.at(-1)?.ayah])).toEqual([
      [1, 5], [6, 16], [17, 20],
    ]);
  });

  it("keeps the final verses of a surah on the page before the next surah starts", () => {
    const finalVerses: Ayah[] = [
      { surah: 2, ayah: 283, text: "..." },
      { surah: 2, ayah: 284, text: "..." },
    ];
    const map = starts.map((entry) => ({ ...entry }));
    map[2] = { page: 3, sura: 2, aya: 283 };
    map[3] = { page: 4, sura: 3, aya: 1 };
    expect(buildSurahMushafPages(2, finalVerses, map).at(-1)?.ayat.map((a) => a.ayah)).toEqual([283, 284]);
  });
});
