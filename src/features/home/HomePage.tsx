import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Search,
  Bookmark as BookmarkIcon,
  ChevronLeft,
  Sparkles,
  BookMarked,
  ArrowUpLeft,
  Library,
  AudioLines,
  Headphones,
  Film,
} from "lucide-react";
import { OfflineBanner } from "../../components/StateViews";
import { useOnlineStatus } from "../../hooks/useOnlineStatus";
import { useLastPosition } from "../../hooks/useLastPosition";
import { useBookmarks } from "../../hooks/useBookmarks";
import { loadChapters, loadQpcHafsSurah } from "../../lib/dataLoader";
import { pickAyahOfDay } from "../../lib/ayahOfDay";
import { HomeAudioPlayer } from "../audio/AudioPlayer";
import type { Ayah, ChapterMeta } from "../../lib/types";

export function HomePage() {
  const online = useOnlineStatus();
  const navigate = useNavigate();
  const { position, loading: positionLoading } = useLastPosition();
  const { bookmarks } = useBookmarks();
  const [chapters, setChapters] = useState<ChapterMeta[]>([]);
  const [query, setQuery] = useState("");
  const [featured, setFeatured] = useState<{ ayah: Ayah; surahName: string } | null>(null);

  useEffect(() => {
    let active = true;
    void loadChapters()
      .then((items) => {
        if (active) setChapters(items);
      })
      .catch((error: unknown) => console.error("Home page chapters failed to load", error));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    const [surah, ayahNum] = pickAyahOfDay();
    void Promise.all([loadQpcHafsSurah(surah), loadChapters()])
      .then(([ayat, items]) => {
        if (!active) return;
        const found = ayat.find((item) => item.ayah === ayahNum) ?? ayat[0];
        const name = items.find((item) => item.id === surah)?.name ?? "";
        if (found) setFeatured({ ayah: found, surahName: name });
      })
      .catch((error: unknown) => console.error("Daily ayah failed to load", error));
    return () => { active = false; };
  }, []);

  const continueChapter = useMemo(
    () => chapters.find((chapter) => chapter.id === position?.surah) ?? chapters.find((chapter) => chapter.id === 2),
    [chapters, position?.surah],
  );
  const continueAyah = position?.ayah ?? 1;
  const currentProgress = continueChapter
    ? Math.min(100, Math.max(0, Math.round(((position?.ayah ?? 0) / continueChapter.totalVerses) * 100)))
    : 0;

  function goToSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate(query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : "/search");
  }

  return (
    <div className="home-page home-hybrid max-w-2xl mx-auto">
      <OfflineBanner online={online} />

      <header className="home-topbar">
        <div className="home-brand-mark" aria-hidden="true"><BookOpen size={25} strokeWidth={1.8} /></div>
        <div className="home-brand-copy">
          <p className="home-brand-kicker">Q R A N   G O L D</p>
          <h1>قُرآن</h1>
          <p className="home-tagline">رفيق رحلتك مع القرآن الكريم</p>
        </div>
        <Link to="/settings" className="home-profile-link" aria-label="الإعدادات">
          <Sparkles size={20} />
        </Link>
      </header>

      <form onSubmit={goToSearch} className="home-search home-search-hybrid" role="search">
        <Search aria-hidden="true" className="home-search-icon" size={20} />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="ابحث عن سورة أو آية..."
          aria-label="ابحث في القرآن الكريم"
        />
        <button type="submit" aria-label="تنفيذ البحث"><ArrowUpLeft size={19} /></button>
      </form>

      <section className="home-section" aria-labelledby="continue-heading">
        <div className="home-section-heading">
          <div>
            <p className="home-eyebrow">YOUR READING</p>
            <h2 id="continue-heading">أكمل من حيث وصلت</h2>
          </div>
          <Link to="/quran" className="home-text-link">كل السور <ChevronLeft size={16} /></Link>
        </div>

        {continueChapter && (
          <Link to={`/quran/${continueChapter.id}?ayah=${continueAyah}`} className="home-continue home-surface home-continue-hybrid">
            <span className="home-continue-emblem"><BookOpen size={27} /></span>
            <span className="home-continue-copy">
              <span className="home-continue-label">{position ? "آخر موضع قراءة محفوظ" : "ابدأ رحلتك القرآنية"}</span>
              <span className="home-continue-title">سورة {continueChapter.name}</span>
              <span className="home-continue-meta">الآية {continueAyah} من {continueChapter.totalVerses}</span>
            </span>
            <span className="home-continue-action"><ChevronLeft size={22} /></span>
          </Link>
        )}
        {position?.updatedAt && (
          <p className="home-last-read" aria-live="polite">
            آخر قراءة: {new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" }).format(position.updatedAt)}
          </p>
        )}
      </section>

      {featured && (
        <section className="home-featured home-surface home-featured-hybrid" aria-labelledby="ayah-of-day-title">
          <div className="home-featured-topline">
            <span className="home-featured-label"><Sparkles size={15} /> آية اليوم</span>
            <span className="home-featured-ornament" aria-hidden="true">۞</span>
          </div>
          <p dir="rtl" lang="ar" className="home-featured-ayah">{featured.ayah.text}</p>
          <div className="home-featured-footer">
            <span className="home-featured-source">سورة {featured.surahName} · الآية {featured.ayah.ayah}</span>
            <Link to={`/quran/${featured.ayah.surah}?ayah=${featured.ayah.ayah}`} className="home-featured-link">
              افتح في المصحف <ChevronLeft size={17} />
            </Link>
          </div>
        </section>
      )}

      <section className="home-section" aria-labelledby="listen-heading">
        <div className="home-section-heading">
          <div>
            <p className="home-eyebrow">LISTEN</p>
            <h2 id="listen-heading">استمع إلى القرآن</h2>
          </div>
        </div>
        <div className="home-listen-card home-surface qran-audio-home-card">
          <span className="home-listen-icon"><Headphones size={25} /></span>
          <div className="home-listen-copy">
            <strong>مكتبة الاستماع</strong>
            <span>اختر أي سورة وقارئ، وأنشئ قائمة تلاواتك</span>
          </div>
          <AudioLines size={22} className="qran-audio-card-mark" />
          <HomeAudioPlayer />
        </div>
      </section>

      <section className="home-section" aria-labelledby="discover-heading">
        <div className="home-section-heading">
          <div>
            <p className="home-eyebrow">DISCOVER</p>
            <h2 id="discover-heading">اكتشف المزيد</h2>
          </div>
        </div>
        <div className="home-discover-grid">
          <Link to="/video-download" className="home-discover-card home-surface">
            <span className="home-discover-icon"><Film size={24} /></span>
            <strong>تحميل الفيديوهات</strong>
            <span>حلّل رابط الفيديو وحمّله</span>
            <ChevronLeft className="home-discover-arrow" size={18} />
          </Link>
          <Link to="/quran" className="home-discover-card home-surface">
            <span className="home-discover-icon"><Library size={24} /></span>
            <strong>فهرس السور</strong>
            <span>تصفح سور القرآن الكريم</span>
            <ChevronLeft className="home-discover-arrow" size={18} />
          </Link>
          <div className="home-discover-card home-surface home-discover-upcoming" aria-label="الأذكار، قريبًا">
            <span className="home-discover-icon"><BookMarked size={24} /></span>
            <strong>الأذكار</strong>
            <span>الصباح والمساء وأذكار اليوم</span>
            <span className="home-coming-soon">قريبًا</span>
          </div>
        </div>
      </section>

      <section className="home-section" aria-labelledby="progress-heading">
        <div className="home-section-heading">
          <div>
            <p className="home-eyebrow">YOUR PROGRESS</p>
            <h2 id="progress-heading">إنجازك في القراءة</h2>
          </div>
        </div>
        <div className="home-progress-card home-surface">
          <div className="home-progress-main">
            <span className="home-progress-caption">موضعك في السورة الحالية</span>
            <strong>{continueChapter ? `سورة ${continueChapter.name}` : "جارٍ التحميل..."}</strong>
            <span className="home-progress-detail">
              {position ? `الآية ${position.ayah} من ${continueChapter?.totalVerses ?? "—"}` : "لم يتم حفظ قراءة بعد"}
            </span>
          </div>
          <div className="home-progress-ring" style={{ "--progress": `${currentProgress}%` } as React.CSSProperties} aria-label={`التقدم في السورة ${currentProgress}%`}>
            <span>{positionLoading ? "…" : `${currentProgress}٪`}</span>
          </div>
          <div className="home-progress-footer">
            <span><BookmarkIcon size={16} /> العلامات المحفوظة</span>
            <strong className="tabular-ltr">{bookmarks.length}</strong>
            <Link to="/settings" aria-label="عرض العلامات المحفوظة"><ChevronLeft size={18} /></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
