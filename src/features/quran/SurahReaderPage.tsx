import { useEffect, useRef, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ChevronRight, ChevronLeft, BookOpenText, ChevronUp, BookmarkPlus, Bookmark, ChevronDown, Trash2 } from "lucide-react";
import { TopBar } from "../../components/TopBar";
import { LoadingState, ErrorState } from "../../components/StateViews";
import { ReaderToolbar, backgroundStyle } from "./ReaderToolbar";
import { SurahListenControl } from "./SurahListenControl";
import { loadChapters, loadQpcHafsSurah } from "../../lib/dataLoader";
import { MushafPageView } from "./MushafPageView";
import { getReaderSettings, setReaderSettings } from "../../lib/settings";
import { useBookmarks } from "../../hooks/useBookmarks";
import { useLastPosition } from "../../hooks/useLastPosition";
import type { Ayah, ChapterMeta, ReaderSettings as ReaderSettingsT } from "../../lib/types";

export function SurahReaderPage() {
  const { surahId } = useParams();
  const navigate = useNavigate();
  const id = Number(surahId);
  const [chapters, setChapters] = useState<ChapterMeta[] | null>(null);
  const [ayat, setAyat] = useState<Ayah[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<ReaderSettingsT>(() => ({ ...getReaderSettings(), mode: "scroll" }));
  const [currentAyah, setCurrentAyah] = useState(1);
  const [selectedAyah, setSelectedAyah] = useState(1);
  const [savedPlacesOpen, setSavedPlacesOpen] = useState(false);
  const [bookmarkFeedback, setBookmarkFeedback] = useState("");
  const [showTop, setShowTop] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { bookmarks, toggle } = useBookmarks();
  const { save } = useLastPosition();

  useEffect(() => {
    loadChapters().then(setChapters).catch((e: unknown) => setError(String(e)));
  }, []);

  useEffect(() => {
    setAyat(null);
    setCurrentAyah(1);
    setError(null);
    if (!Number.isInteger(id) || id < 1 || id > 114) {
      setError("رقم سورة غير صحيح");
      return;
    }
    loadQpcHafsSurah(id).then(setAyat).catch((e: unknown) => setError(String(e)));
  }, [id]);

  const chapter = chapters?.find((item) => item.id === id);

  useEffect(() => {
    if (!ayat || !containerRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const target = Number(params.get("ayah") ?? "0");
    if (target > 0) {
      setCurrentAyah(target);
      requestAnimationFrame(() => {
        document.getElementById(`ayah-${target}`)?.scrollIntoView({ block: "center" });
      });
    }
  }, [ayat, id]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 500);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!ayat || !containerRef.current) return;
    const elements = Array.from(containerRef.current.querySelectorAll<HTMLElement>("[id^='ayah-']"));
    if (!elements.length) return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting);
      if (!visible.length) return;
      const first = visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]!;
      const number = Number(first.target.id.replace("ayah-", ""));
      if (number) {
        setCurrentAyah(number);
        setSelectedAyah(number);
        void save(id, number);
      }
    }, { rootMargin: "-18% 0px -68% 0px", threshold: 0 });
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [ayat, id, save]);

  function updateSettings(next: ReaderSettingsT) {
    const safeSettings = { ...next, mode: "scroll" as const };
    setSettings(safeSettings);
    setReaderSettings(safeSettings);
  }

  async function saveSelectedPlace() {
    if (!chapter || !Number.isInteger(selectedAyah) || selectedAyah < 1 || selectedAyah > chapter.totalVerses) {
      setBookmarkFeedback("اكتب رقم آية صحيحًا داخل السورة.");
      return;
    }
    const alreadySaved = bookmarks.some((item) => item.id === `${id}:${selectedAyah}`);
    if (alreadySaved) {
      setBookmarkFeedback("هذا الموضع محفوظ بالفعل.");
      return;
    }
    await toggle(id, selectedAyah, chapter.name);
    setBookmarkFeedback(`تم حفظ سورة ${chapter.name} · الآية ${selectedAyah.toLocaleString("ar-EG")}`);
    setSavedPlacesOpen(true);
  }

  function openSavedPlace(surah: number, ayah: number) {
    if (surah === id) {
      document.getElementById(`ayah-${ayah}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      setCurrentAyah(ayah);
      setSelectedAyah(ayah);
      setSavedPlacesOpen(false);
      return;
    }
    navigate(`/quran/${surah}?ayah=${ayah}`);
  }

  if (error) {
    return <div className="max-w-2xl mx-auto"><TopBar title="خطأ" onBack /><ErrorState title="تعذر فتح السورة" description={error} /></div>;
  }

  const previous = chapters?.find((item) => item.id === id - 1);
  const next = chapters?.find((item) => item.id === id + 1);

  return (
    <main className="quran-reader max-w-2xl mx-auto">
      <TopBar
        title={chapter ? `سورة ${chapter.name}` : "جارِ التحميل…"}
        subtitle={chapter ? `${chapter.type === "meccan" ? "مكية" : "مدنية"} · ${chapter.totalVerses} آية` : undefined}
        onBack
        action={
          <div className="flex items-center gap-1.5">
            {chapter?.hasTafsir !== false && <Link to={`/tafsir/${id}/${currentAyah}`} aria-label="التفسير" title="التفسير" className="glass-btn w-9 h-9 rounded-full flex items-center justify-center text-ink-muted"><BookOpenText size={17} /></Link>}
            <SurahListenControl surah={id} surahName={chapter?.name ?? ""} />
          </div>
        }
      />

      <section className="quran-reader-controls">
        <ReaderToolbar settings={settings} onChange={updateSettings} />
      </section>

      {!ayat && <LoadingState label="جارِ تحميل السورة…" />}

      {ayat && chapter && (
        <>
          <section className="quran-surah-intro" aria-label="معلومات السورة">
            <div className="quran-surah-ornament" aria-hidden="true">۞</div>
            {id !== 1 && id !== 9 && <p className="quran-surah-kicker">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</p>}
            <h1>سورة {chapter.name}</h1>
            <p>{chapter.type === "meccan" ? "سورة مكية" : "سورة مدنية"} <span>•</span> {chapter.totalVerses} آية</p>
          </section>

          <section className="quran-bookmark-bar" aria-label="حفظ موضع في السورة">
            <div className="quran-bookmark-bar-main">
              <div className="quran-bookmark-bar-copy">
                <strong>احفظ موضعك في السورة</strong>
                <span>اختر رقم الآية التي تريد الرجوع إليها لاحقًا</span>
              </div>
              <div className="quran-bookmark-select">
                <label htmlFor="bookmark-ayah-number">الآية</label>
                <input
                  id="bookmark-ayah-number"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={chapter.totalVerses}
                  value={selectedAyah}
                  onChange={(event) => setSelectedAyah(Number(event.target.value))}
                  aria-label="رقم الآية المراد حفظ موضعها"
                />
                <button type="button" onClick={() => void saveSelectedPlace()}>
                  <BookmarkPlus size={17} />
                  حفظ الموضع
                </button>
              </div>
            </div>
            <div className="quran-bookmark-bar-footer">
              <button type="button" className="quran-bookmark-list-toggle" onClick={() => setSavedPlacesOpen((open) => !open)} aria-expanded={savedPlacesOpen}>
                <Bookmark size={16} />
                مواضعي المحفوظة ({bookmarks.length})
                <ChevronDown size={16} className={savedPlacesOpen ? "is-open" : ""} />
              </button>
              {bookmarkFeedback && <span className="quran-bookmark-feedback" role="status">{bookmarkFeedback}</span>}
            </div>
            {savedPlacesOpen && (
              <div className="quran-bookmark-list">
                {bookmarks.length === 0 ? (
                  <p>لم تحفظ أي مواضع بعد. اختر رقم آية واضغط «حفظ الموضع».</p>
                ) : bookmarks.map((item) => (
                  <div className="quran-bookmark-item" key={item.id}>
                    <button type="button" className="quran-bookmark-open" onClick={() => openSavedPlace(item.surah, item.ayah)}>
                      <span>سورة {item.surahName}</span>
                      <strong>الآية {item.ayah.toLocaleString("ar-EG")}</strong>
                    </button>
                    <button type="button" className="quran-bookmark-remove" aria-label={`حذف موضع سورة ${item.surahName} الآية ${item.ayah}`} onClick={() => void toggle(item.surah, item.ayah, item.surahName)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div ref={containerRef} className="quran-reading-surface" style={backgroundStyle(settings.background)}>
            <MushafPageView
              ayat={ayat}
              fontSizePx={settings.fontSizePx}
              surahName={chapter.name}
            />
          </div>

          <div className="quran-reader-current">
            <span>أنت تقرأ الآن</span>
            <strong>سورة {chapter.name} · الآية {currentAyah}</strong>
            <Link to={`/tafsir/${id}/${currentAyah}`}>التفسير <ChevronLeft size={14} /></Link>
          </div>

          <nav className="quran-surah-navigation" aria-label="التنقل بين السور">
            {previous ? <Link to={`/quran/${previous.id}`}><ChevronRight size={18} /><span><small>السورة السابقة</small><strong>{previous.name}</strong></span></Link> : <span />}
            {next ? <Link to={`/quran/${next.id}`}><span><small>السورة التالية</small><strong>{next.name}</strong></span><ChevronLeft size={18} /></Link> : <span />}
          </nav>
          <p className="quran-reader-note">النص: مصحف حفص النصي · <a href="https://quranpedia.net" target="_blank" rel="noreferrer">Quranpedia.net</a> · إصدار 2026-09-30</p>
          {showTop && <button className="quran-back-to-top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="العودة إلى أعلى الصفحة"><ChevronUp size={20} /></button>}
        </>
      )}
    </main>
  );
}
