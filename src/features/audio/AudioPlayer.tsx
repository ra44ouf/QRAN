import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AudioLines, Play, Pause, SkipBack, SkipForward, ListMusic, Plus, X, Headphones, Download } from "lucide-react";
import { RECITERS, audioUrlFor, type Reciter } from "../../lib/reciters";
import { loadChapters } from "../../lib/dataLoader";
import { downloadSurahAudio, getPlayableAudioUrl, isAudioDownloaded } from "../../lib/audioDownloads";
import type { ChapterMeta } from "../../lib/types";

type AudioContextValue = {
  chapters: ChapterMeta[];
  currentSurah: number | null;
  reciter: Reciter;
  queue: number[];
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  panelOpen: boolean;
  dockVisible: boolean;
  playSurah: (id: number) => void;
  toggle: () => void;
  next: () => void;
  previous: () => void;
  seek: (time: number) => void;
  chooseReciter: (id: string) => void;
  addToQueue: (id: number) => void;
  removeFromQueue: (id: number) => void;
  setPanelOpen: (open: boolean) => void;
  setDockVisible: (visible: boolean) => void;
  downloadCurrent: () => Promise<void>;
};

const AudioContext = createContext<AudioContextValue | null>(null);
const STORAGE_KEY = "qran-audio-session-v1";
const DEFAULT_RECITER = RECITERS[0]!;

export function AudioPlayerProvider({ children }: { children: ReactNode }) {
  const [chapters, setChapters] = useState<ChapterMeta[]>([]);
  const [currentSurah, setCurrentSurah] = useState<number | null>(null);
  const [reciter, setReciter] = useState<Reciter>(DEFAULT_RECITER);
  const [queue, setQueue] = useState<number[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [panelOpen, setPanelOpen] = useState(false);
  const [dockVisible, setDockVisible] = useState(() => {
    try {
      return localStorage.getItem("qran-audio-dock-visible-v1") !== "false";
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("qran-audio-dock-visible-v1", String(dockVisible));
    } catch { /* Ignore unavailable local storage. */ }
  }, [dockVisible]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const restoreTimeRef = useRef(0);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    void loadChapters().then(setChapters).catch((error) => console.error("Audio chapters failed to load", error));
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") as { surah?: number; reciterId?: string; time?: number; queue?: number[] } | null;
      if (saved?.surah && saved.surah >= 1 && saved.surah <= 114) {
        setCurrentSurah(saved.surah);
        setQueue(Array.isArray(saved.queue) && saved.queue.length ? saved.queue.filter((id) => id >= 1 && id <= 114) : [saved.surah]);
        setReciter(RECITERS.find((item) => item.id === saved.reciterId) ?? DEFAULT_RECITER);
        restoreTimeRef.current = Math.max(0, saved.time ?? 0);
      }
    } catch { /* Ignore malformed local playback state. */ }
  }, []);

  const playSurah = useCallback((id: number) => {
    if (id < 1 || id > 114) return;
    setCurrentSurah(id);
    setDockVisible(true);
    setQueue((items) => items.includes(id) ? items : [...items, id]);
    setCurrentTime(0);
    setDuration(0);
    const audio = audioRef.current;
    if (!audio) return;
    void (async () => {
      try {
        const remoteUrl = audioUrlFor(reciter.id, reciter.bitrate, id);
        if (!navigator.onLine && !(await isAudioDownloaded(reciter, id))) {
          setIsPlaying(false);
          return;
        }
        const playableUrl = await getPlayableAudioUrl(remoteUrl);
        if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = playableUrl.startsWith("blob:") ? playableUrl : null;
        audio.src = playableUrl;
        audio.load();
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    })();
  }, [reciter]);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      void (async () => {
        try {
          if (!audio.src && currentSurah) {
            const remoteUrl = audioUrlFor(reciter.id, reciter.bitrate, currentSurah);
            if (!navigator.onLine && !(await isAudioDownloaded(reciter, currentSurah))) return;
            const playableUrl = await getPlayableAudioUrl(remoteUrl);
            if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
            objectUrlRef.current = playableUrl.startsWith("blob:") ? playableUrl : null;
            audio.src = playableUrl;
          }
          await audio.play();
          setIsPlaying(true);
        } catch { setIsPlaying(false); }
      })();
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, [currentSurah, reciter]);

  const next = useCallback(() => {
    if (!currentSurah) return;
    const index = queue.indexOf(currentSurah);
    const nextId = index >= 0 ? queue[index + 1] : undefined;
    if (nextId) playSurah(nextId);
  }, [currentSurah, queue, playSurah]);

  const previous = useCallback(() => {
    if (!currentSurah) return;
    const audio = audioRef.current;
    if (audio && audio.currentTime > 5) { audio.currentTime = 0; setCurrentTime(0); return; }
    const index = queue.indexOf(currentSurah);
    const previousId = index > 0 ? queue[index - 1] : undefined;
    if (previousId) playSurah(previousId);
    else if (audio) { audio.currentTime = 0; setCurrentTime(0); }
  }, [currentSurah, queue, playSurah]);

  const seek = useCallback((time: number) => {
    const audio = audioRef.current;
    if (audio && Number.isFinite(audio.duration)) {
      audio.currentTime = Math.max(0, Math.min(audio.duration, time));
      setCurrentTime(audio.currentTime);
    }
  }, []);

  const chooseReciter = useCallback((id: string) => {
    const selected = RECITERS.find((item) => item.id === id);
    if (!selected) return;
    const audio = audioRef.current;
    const wasPlaying = Boolean(audio && !audio.paused);
    const time = audio?.currentTime ?? 0;
    setReciter(selected);
    if (currentSurah && audio) {
      void (async () => {
        try {
          const remoteUrl = audioUrlFor(selected.id, selected.bitrate, currentSurah);
          if (!navigator.onLine && !(await isAudioDownloaded(selected, currentSurah))) {
            setIsPlaying(false);
            return;
          }
          const playableUrl = await getPlayableAudioUrl(remoteUrl);
          if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
          objectUrlRef.current = playableUrl.startsWith("blob:") ? playableUrl : null;
          audio.src = playableUrl;
          audio.load();
          audio.onloadedmetadata = () => {
            if (time > 0 && Number.isFinite(audio.duration)) audio.currentTime = Math.min(time, audio.duration);
            if (wasPlaying) void audio.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
          };
        } catch { setIsPlaying(false); }
      })();
    }
  }, [currentSurah]);

  const downloadCurrent = useCallback(async () => {
    if (!currentSurah) throw new Error("اختر سورة أولًا.");
    await downloadSurahAudio(reciter, currentSurah);
  }, [currentSurah, reciter]);

  const addToQueue = useCallback((id: number) => setQueue((items) => items.includes(id) ? items : [...items, id]), []);
  const removeFromQueue = useCallback((id: number) => setQueue((items) => items.filter((item) => item !== id)), []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const update = () => setCurrentTime(audio.currentTime || 0);
    const metadata = () => {
      setDuration(audio.duration || 0);
      if (restoreTimeRef.current > 0) {
        audio.currentTime = Math.min(restoreTimeRef.current, audio.duration || restoreTimeRef.current);
        restoreTimeRef.current = 0;
      }
    };
    const ended = () => {
      const index = queue.indexOf(currentSurah ?? -1);
      const nextId = index >= 0 ? queue[index + 1] : undefined;
      if (nextId) playSurah(nextId);
      else setIsPlaying(false);
    };
    const onPause = () => setIsPlaying(false);
    const onPlay = () => setIsPlaying(true);
    audio.addEventListener("timeupdate", update);
    audio.addEventListener("loadedmetadata", metadata);
    audio.addEventListener("ended", ended);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("play", onPlay);
    return () => {
      audio.removeEventListener("timeupdate", update);
      audio.removeEventListener("loadedmetadata", metadata);
      audio.removeEventListener("ended", ended);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("play", onPlay);
    };
  }, [queue, currentSurah, playSurah]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ surah: currentSurah, reciterId: reciter.id, time: currentTime, queue }));
    } catch { /* Storage may be unavailable in private browsing. */ }
  }, [currentSurah, reciter, currentTime, queue]);

  useEffect(() => () => {
    audioRef.current?.pause();
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
  }, []);

  const value = useMemo<AudioContextValue>(() => ({
    chapters, currentSurah, reciter, queue, isPlaying, currentTime, duration, panelOpen, dockVisible,
    playSurah, toggle, next, previous, seek, chooseReciter, addToQueue, removeFromQueue, setPanelOpen, setDockVisible, downloadCurrent,
  }), [chapters, currentSurah, reciter, queue, isPlaying, currentTime, duration, panelOpen, dockVisible, playSurah, toggle, next, previous, seek, chooseReciter, addToQueue, removeFromQueue, downloadCurrent]);
  return (
    <AudioContext.Provider value={value}>
      {children}
      <audio ref={audioRef} preload="none" />
    </AudioContext.Provider>
  );
}

export function useAudioPlayer() {
  const value = useContext(AudioContext);
  if (!value) throw new Error("useAudioPlayer must be used inside AudioPlayerProvider");
  return value;
}

function timeLabel(value: number) {
  if (!Number.isFinite(value) || value < 0) return "٠:٠٠";
  return `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, "0")}`;
}

export function HomeAudioPlayer() {
  const player = useAudioPlayer();
  const [selectedSurah, setSelectedSurah] = useState(2);
  const current = player.chapters.find((item) => item.id === player.currentSurah);
  return (
    <div className="qran-audio-home">
      <div className="qran-audio-selects" dir="rtl">
        <label>السورة
          <select value={selectedSurah} onChange={(event) => setSelectedSurah(Number(event.target.value))}>
            {player.chapters.map((chapter) => <option key={chapter.id} value={chapter.id}>{chapter.id}. {chapter.name}</option>)}
          </select>
        </label>
        <label>القارئ
          <select value={player.reciter.id} onChange={(event) => player.chooseReciter(event.target.value)}>
            {RECITERS.map((item) => <option key={item.id} value={item.id}>{item.nameAr}</option>)}
          </select>
        </label>
      </div>
      <div className="qran-audio-actions" dir="rtl">
        <button type="button" className="qran-audio-primary" onClick={() => { player.setDockVisible(true); player.setPanelOpen(true); player.playSurah(selectedSurah); }}>
          <Play size={17} fill="currentColor"/> استمع الآن
        </button>
        <button type="button" className="qran-audio-secondary" onClick={() => player.addToQueue(selectedSurah)}>
          <Plus size={17}/> أضف للقائمة
        </button>
        <button type="button" className="qran-audio-secondary" onClick={() => player.setPanelOpen(true)}>
          <ListMusic size={17}/> قائمة التشغيل
        </button>
      </div>
      {player.currentSurah && (
        <div className="qran-audio-inline" dir="rtl">
          <span className="qran-audio-dot" />
          <span>{player.isPlaying ? "يُشغّل الآن" : "آخر استماع"}: سورة {current?.name ?? player.currentSurah}</span>
          <button type="button" onClick={() => { player.setDockVisible(true); player.setPanelOpen(true); }}>فتح المشغل</button>
        </div>
      )}
    </div>
  );
}

export function AudioPlayerDock() {
  const player = useAudioPlayer();
  const chapter = player.chapters.find((item) => item.id === player.currentSurah);
  if (!player.currentSurah) return null;
  const progress = player.duration > 0 ? Math.min(100, (player.currentTime / player.duration) * 100) : 0;
  return (
    <>
      {player.panelOpen && (
        <section className="qran-audio-panel" dir="rtl" aria-label="مشغل القرآن">
          <div className="qran-audio-panel-head">
            <div><span>مشغل QRAN Gold</span><strong>سورة {chapter?.name ?? player.currentSurah}</strong><small>{player.reciter.nameAr}</small></div>
            <button type="button" aria-label="إغلاق المشغل" onClick={() => player.setPanelOpen(false)}><X size={20}/></button>
          </div>
          <label className="qran-audio-range" dir="ltr">
            <input type="range" min="0" max={Math.max(1, player.duration)} value={Math.min(player.currentTime, player.duration || 0)} onChange={(event) => player.seek(Number(event.target.value))}/>
            <span><span>{timeLabel(player.currentTime)}</span><span>{timeLabel(player.duration)}</span></span>
          </label>
          <div className="qran-audio-panel-controls" dir="ltr">
            <button type="button" aria-label="السورة السابقة" onClick={player.previous}><SkipBack size={21}/></button>
            <button type="button" className="main" aria-label={player.isPlaying ? "إيقاف مؤقت" : "تشغيل"} onClick={player.toggle}>{player.isPlaying ? <Pause size={23}/> : <Play size={23} fill="currentColor"/>}</button>
            <button type="button" aria-label="السورة التالية" onClick={player.next}><SkipForward size={21}/></button>
            <span><AudioLines size={19}/></span>
          </div>
          <button type="button" className="qran-audio-secondary mt-3" onClick={() => void player.downloadCurrent().catch((error: unknown) => window.alert(error instanceof Error ? error.message : "تعذر تنزيل السورة."))}>
            <Download size={17}/> تنزيل السورة للاستماع دون إنترنت
          </button>
          <div className="qran-audio-queue">
            <div className="qran-audio-queue-title"><strong>قائمة التشغيل ({player.queue.length})</strong><span>تُشغّل السور بالترتيب</span></div>
            {player.chapters.filter((item) => player.queue.includes(item.id)).map((item) => (
              <div className={item.id === player.currentSurah ? "active" : ""} key={item.id}>
                <button type="button" onClick={() => player.playSurah(item.id)}>سورة {item.name}</button>
                {item.id !== player.currentSurah && <button type="button" aria-label={`حذف سورة ${item.name} من القائمة`} onClick={() => player.removeFromQueue(item.id)}><X size={15}/></button>}
              </div>
            ))}
          </div>
        </section>
      )}
      {player.dockVisible && <div className="qran-audio-dock" dir="rtl">
        <button type="button" className="qran-audio-dock-main" onClick={() => player.setPanelOpen(!player.panelOpen)} aria-label="فتح مشغل القرآن"><Headphones size={20}/></button>
        <button type="button" className="qran-audio-dock-title" onClick={() => player.setPanelOpen(true)}><strong>سورة {chapter?.name ?? player.currentSurah}</strong><small>{player.reciter.nameAr}</small></button>
        <button type="button" className="qran-audio-dock-close" aria-label="إغلاق شريط الاستماع" title="إغلاق الشريط مع استمرار التلاوة" onClick={() => { player.setPanelOpen(false); player.setDockVisible(false); }}><X size={18}/></button>
        <button type="button" className="qran-audio-dock-play" onClick={player.toggle} aria-label={player.isPlaying ? "إيقاف مؤقت" : "تشغيل"}>{player.isPlaying ? <Pause size={20}/> : <Play size={20} fill="currentColor"/>}</button>
        <span className="qran-audio-dock-progress" style={{ width: `${progress}%` }} />
      </div>}
    </>
  );
}
