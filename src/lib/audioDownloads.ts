import { audioUrlFor, type Reciter } from "./reciters";

const CACHE_NAME = "qran-audio-downloads-v1";
const INDEX_KEY = "qran-audio-download-index-v1";

export interface AudioDownload {
  key: string;
  surah: number;
  reciterId: string;
  reciterName: string;
  url: string;
  size: number;
  downloadedAt: number;
}

function downloadKey(reciter: Reciter, surah: number): string {
  return `${reciter.id}:${surah}`;
}

function readIndex(): AudioDownload[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(INDEX_KEY) || "[]");
    return Array.isArray(value) ? value as AudioDownload[] : [];
  } catch {
    return [];
  }
}

function writeIndex(items: AudioDownload[]): void {
  try {
    localStorage.setItem(INDEX_KEY, JSON.stringify(items));
  } catch {
    throw new Error("تعذر حفظ فهرس التنزيلات على هذا الجهاز.");
  }
}

function getCache(): Promise<Cache> {
  if (!("caches" in window)) {
    return Promise.reject(new Error("التنزيل دون إنترنت غير مدعوم في هذا المتصفح."));
  }
  return caches.open(CACHE_NAME);
}

export async function listAudioDownloads(): Promise<AudioDownload[]> {
  const items = readIndex();
  const cache = await getCache();
  const valid: AudioDownload[] = [];
  for (const item of items) {
    if (await cache.match(item.url)) valid.push(item);
  }
  if (valid.length !== items.length) writeIndex(valid);
  return valid.sort((a, b) => b.downloadedAt - a.downloadedAt);
}

export async function isAudioDownloaded(reciter: Reciter, surah: number): Promise<boolean> {
  const url = audioUrlFor(reciter.id, reciter.bitrate, surah);
  const cache = await getCache();
  return Boolean(await cache.match(url));
}

export async function downloadSurahAudio(
  reciter: Reciter,
  surah: number,
  onProgress?: (loaded: number, total: number) => void,
): Promise<AudioDownload> {
  if (!Number.isInteger(surah) || surah < 1 || surah > 114) {
    throw new Error("رقم السورة غير صحيح.");
  }

  const url = audioUrlFor(reciter.id, reciter.bitrate, surah);
  const cache = await getCache();
  const existing = await cache.match(url);
  if (existing) {
    const saved = readIndex().find((item) => item.url === url);
    if (saved) return saved;
  }

  if (!navigator.onLine) throw new Error("اتصل بالإنترنت لتنزيل السورة أولًا.");

  const response = await fetch(url, { mode: "cors", credentials: "omit" });
  if (!response.ok || response.type === "opaque") {
    throw new Error("مصدر الصوت لا يسمح بحفظ الملف محليًا. جرّب مرة أخرى لاحقًا.");
  }

  const total = Number(response.headers.get("content-length")) || 0;
  // Use ArrayBuffer-backed views: newer TypeScript DOM types reject views
  // whose backing buffer may be SharedArrayBuffer as BlobPart values.
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let loaded = 0;
  if (response.body) {
    const reader = response.body.getReader();
    while (true) {
      const result = await reader.read();
      if (result.done) break;
      const chunk = new Uint8Array(result.value.byteLength);
      chunk.set(result.value);
      chunks.push(chunk);
      loaded += chunk.byteLength;
      onProgress?.(loaded, total);
    }
  } else {
    const fallback = await response.arrayBuffer();
    chunks.push(new Uint8Array(fallback));
    loaded = fallback.byteLength;
    onProgress?.(loaded, total || loaded);
  }
  const blob = new Blob(chunks, { type: response.headers.get("content-type") || "audio/mpeg" });
  if (!blob.size) throw new Error("ملف الصوت الذي وصل فارغ.");
  if (total && blob.size < total) throw new Error("لم يكتمل تنزيل ملف الصوت.");

  if (navigator.storage?.estimate) {
    const estimate = await navigator.storage.estimate();
    const available = (estimate.quota ?? 0) - (estimate.usage ?? 0);
    if (available > 0 && blob.size > available) {
      throw new Error("المساحة المتاحة على الجهاز لا تكفي لحفظ هذه السورة.");
    }
  }

  await cache.put(url, new Response(blob, {
    headers: {
      "Content-Type": response.headers.get("content-type") || "audio/mpeg",
      "Content-Length": String(blob.size),
    },
  }));

  const item: AudioDownload = {
    key: downloadKey(reciter, surah),
    surah,
    reciterId: reciter.id,
    reciterName: reciter.nameAr,
    url,
    size: blob.size,
    downloadedAt: Date.now(),
  };
  writeIndex([...readIndex().filter((entry) => entry.url !== url), item]);
  onProgress?.(blob.size, blob.size);
  return item;
}

export async function getPlayableAudioUrl(url: string): Promise<string> {
  const cache = await getCache();
  const response = await cache.match(url);
  if (!response) return url;
  const blob = await response.blob();
  return URL.createObjectURL(blob);
}

export async function deleteAudioDownload(url: string): Promise<void> {
  const cache = await getCache();
  await cache.delete(url);
  writeIndex(readIndex().filter((item) => item.url !== url));
}

export function formatAudioSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 MB";
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.ceil(bytes / 1024)} KB`;
}
