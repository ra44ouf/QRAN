import { useEffect, useRef, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ChevronRight, ChevronLeft, BookOpenText, ChevronUp, CornerUpRight } from "lucide-react";
import { TopBar } from "../../components/TopBar";
import { LoadingState, ErrorState } from "../../components/StateViews";
import { ReaderToolbar, backgroundStyle } from "./ReaderToolbar";
import { SurahListenControl } from "./SurahListenControl";
import { loadChapters, loadSurah } from "../../lib/dataLoader";
import { MushafPageView } from "./MushafPageView";
import { getReaderSettings, setReaderSettings } from "../../lib/settings";
import { useBookmarks } from "../../hooks/useBookmarks";
import { useLastPosition } from "../../hooks/useLastPosition";
import type { Ayah, ChapterMeta, ReaderSettings as ReaderSettingsT } from "../../lib/types";

type ReturnPosition = { surah: number; ayah: number };
const RETURN_POSITION_KEY = "quran:return-position:v1";

function readReturnPosition(): ReturnPosition | null {
  try {
    const value = JSON.parse(localStorage.getItem(RETURN_POSITION_KEY) ?? "null") as ReturnPosition | null;
    if (value && Number.isInteger(value.surah) && value.surah >= 1 && value.surah <= 114 && Number.isInteger(value.ayah) && value.ayah > 0) return value;
  } catch {
    // Ignore malformed local data and start without a saved return point.
  }
  return null;
}

export function SurahReaderPage() {
  const { surahId } = useParams();
  const navigate = useNavigate();
  const id = Number(surahId);
  const [chapters, setChapters] = useState<ChapterMeta[] | null>(null);
  const [ayat, setAyat] = useState<Ayah[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<ReaderSettingsT>(() => ({ ...getReaderSettings(), mode: "scroll" }));
  const [currentAyah, setCurrentAyah] = useState(1);
  const [returnPosition, setReturnPosition] = useState<ReturnPosition | null>(readReturnPosition);
  const [showTop, setShowTop] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { isBookmarked, toggle } = useBookmarks();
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
    loadSurah(id).then(setAyat).catch((e: unknown) => setError(String(e)));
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

  function setReturnAyah(ayah: number) {
    const next = { surah: id, ayah };
    setReturnPosition(next);
    try {
      localStorage.setItem(RETURN_POSITION_KEY, JSON.stringify(next));
    } catch {
      // The in-memory return point still works for this visit if storage is unavailable.
    }
  }

  function goToReturnPosition() {
    if (!returnPosition) return;
    if (returnPosition.surah === id) {
      document.getElementById(`ayah-${returnPosition.ayah}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      setCurrentAyah(returnPosition.ayah);
      return;
    }
    navigate(`/quran/${returnPosition.surah}?ayah=${returnPosition.ayah}`);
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
            <p className="quran-surah-kicker">بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيمِ</p>
            <h1>سورة {chapter.name}</h1>
            <p>{chapter.type === "meccan" ? "سورة مكية" : "سورة مدنية"} <span>•</span> {chapter.totalVerses} آية</p>
          </section>

          {returnPosition && (
            <button type="button" className="quran-return-position" onClick={goToReturnPosition}>
              <CornerUpRight size={17} />
              <span>الرجوع إلى موضعك المحفوظ</span>
              <strong>{returnPosition.surah === id ? `الآية ${returnPosition.ayah.toLocaleString("ar-EG")}` : `سورة ${chapters?.find((item) => item.id === returnPosition.surah)?.name ?? returnPosition.surah} · ${returnPosition.ayah.toLocaleString("ar-EG")}`}</strong>
            </button>
          )}

          <div ref={containerRef} className="quran-reading-surface" style={backgroundStyle(settings.background)}>
            <MushafPageView
              ayat={ayat}
              fontSizePx={settings.fontSizePx}
              surahName={chapter.name}
              isBookmarked={(ayah) => isBookmarked(id, ayah)}
              onToggleBookmark={(ayah) => void toggle(id, ayah, chapter.name)}
              onSetReturnPosition={setReturnAyah}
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
          <p className="quran-reader-note">النص بالرسم العثماني · رواية حفص عن عاصم</p>
          {showTop && <button className="quran-back-to-top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="العودة إلى أعلى الصفحة"><ChevronUp size={20} /></button>}
        </>
      )}
    </main>
  );
}
