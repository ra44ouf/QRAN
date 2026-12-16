import { useEffect, useMemo, useState } from "react";
import { ArrowDownToLine, CheckCircle2, Film, Link2, LoaderCircle, Music2, ShieldCheck, Video, XCircle } from "lucide-react";

type DownloadState = "idle" | "checking" | "ready" | "downloading" | "done" | "error";

function formatBytes(bytes: number | null) {
  if (bytes === null || !Number.isFinite(bytes)) return "غير معروف";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} كيلوبايت`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} ميجابايت`;
}

function getFileName(url: string, type: string) {
  try {
    const pathname = new URL(url).pathname;
    const name = decodeURIComponent(pathname.split("/").pop() || "");
    if (name && /\.(mp4|webm|mov|m4v)$/i.test(name)) return name;
  } catch {
    // The URL is validated before this helper is used.
  }
  const extension = type.includes("webm") ? "webm" : type.includes("quicktime") ? "mov" : "mp4";
  return `qran-video-${Date.now()}.${extension}`;
}

export function VideoDownloadPage() {
  const [url, setUrl] = useState("");
  const [state, setState] = useState<DownloadState>("idle");
  const [error, setError] = useState("");
  const [size, setSize] = useState<number | null>(null);
  const [contentType, setContentType] = useState("");
  const [progress, setProgress] = useState(0);
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => () => {
    if (previewUrl.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const isVideo = useMemo(() => /^(video\/|application\/octet-stream)/i.test(contentType), [contentType]);

  async function analyze() {
    setError("");
    setSize(null);
    setContentType("");
    setProgress(0);
    setState("checking");
    if (previewUrl.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
    setPreviewUrl("");

    let parsed: URL;
    try {
      parsed = new URL(url.trim());
      if (!["https:", "http:"].includes(parsed.protocol)) throw new Error("invalid");
    } catch {
      setError("اكتب رابطًا صحيحًا يبدأ بـ https:// أو http://");
      setState("error");
      return;
    }

    try {
      let response = await fetch(parsed.href, {
        method: "HEAD",
        mode: "cors",
        credentials: "omit",
      });

      let type = response.headers.get("content-type") || "";
      let length = Number(response.headers.get("content-length"));

      // Some legitimate file hosts do not support HEAD. Retry with a
      // one-byte range request; this does not extract platform watch pages.
      if (!response.ok || !/^(video\/|application\/octet-stream)/i.test(type)) {
        response = await fetch(parsed.href, {
          method: "GET",
          headers: { Range: "bytes=0-0" },
          mode: "cors",
          credentials: "omit",
        });
        type = response.headers.get("content-type") || "";
        length = Number(response.headers.get("content-range")?.split("/")[1])
          || Number(response.headers.get("content-length"));
        await response.body?.cancel();
      }

      if (!response.ok) throw new Error("تعذر الوصول إلى ملف الفيديو.");
      if (!/^(video\/|application\/octet-stream)/i.test(type)) {
        throw new Error("الرابط لا يشير إلى ملف فيديو مباشر يمكن للمتصفح قراءته. جرّب رابط الملف نفسه بدل رابط صفحة المشاهدة.");
      }

      setSize(Number.isFinite(length) && length > 0 ? length : null);
      setContentType(type || "video/mp4");
      setPreviewUrl(parsed.href);
      setState("ready");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "تعذر تحليل الرابط. قد يمنع مصدر الفيديو الوصول المباشر من المتصفح (CORS).");
      setState("error");
    }
  }

  async function download() {
    setError("");
    setProgress(0);
    setState("downloading");
    try {
      const response = await fetch(url.trim(), { mode: "cors", credentials: "omit" });
      if (!response.ok || !response.body) throw new Error("لم نتمكن من قراءة ملف الفيديو.");
      const total = Number(response.headers.get("content-length")) || size || 0;
      const reader = response.body.getReader();
      const chunks: Uint8Array<ArrayBuffer>[] = [];
      let received = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          const chunk = new Uint8Array(value.byteLength);
          chunk.set(value);
          chunks.push(chunk);
          received += chunk.byteLength;
          if (total > 0) setProgress(Math.min(99, Math.round((received / total) * 100)));
        }
      }
      const blob = new Blob(chunks, { type: contentType || "video/mp4" });
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = getFileName(url.trim(), contentType);
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      setProgress(100);
      setState("done");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "فشل التنزيل. قد لا يسمح مصدر الفيديو بالتحميل المباشر.");
      setState("error");
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 pb-28 pt-5" dir="rtl">
      <header className="relative overflow-hidden rounded-[2rem] border border-white/80 bg-gradient-to-br from-[#eaf5ff] via-white to-[#f1f7ff] p-6 shadow-[0_12px_36px_rgba(46,109,166,0.09)]">
        <div className="absolute -left-8 -top-10 h-36 w-36 rounded-full bg-sky-200/40 blur-2xl" />
        <div className="relative flex items-start gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#2e6da6] text-white shadow-lg shadow-blue-900/15"><Video size={27} /></span>
          <div>
            <p className="mb-1 text-xs font-bold tracking-[0.18em] text-[#4f8fc4]">Q R A N   G O L D</p>
            <h1 className="text-2xl font-extrabold text-[#173858]">تحميل الفيديو</h1>
            <p className="mt-2 text-sm leading-7 text-slate-600">أدخل رابط ملف فيديو مباشر، راجع التفاصيل، ثم اختر بدء التنزيل.</p>
          </div>
        </div>
      </header>

      <section className="rounded-3xl border border-white bg-white/85 p-4 shadow-[0_8px_28px_rgba(46,109,166,0.07)] backdrop-blur-xl sm:p-5">
        <label htmlFor="video-url" className="mb-3 block text-sm font-bold text-slate-700">رابط الفيديو</label>
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 focus-within:border-blue-300 focus-within:ring-4 focus-within:ring-blue-100/70">
          <Link2 className="shrink-0 text-slate-400" size={19} />
          <input id="video-url" type="url" inputMode="url" dir="ltr" value={url} onChange={(event) => { setUrl(event.target.value); setState("idle"); setError(""); }} placeholder="https://example.com/video.mp4" className="min-w-0 flex-1 bg-transparent py-2 text-left text-sm text-slate-700 outline-none placeholder:text-slate-400" />
          {url && <button type="button" onClick={() => { setUrl(""); setState("idle"); setError(""); }} aria-label="مسح الرابط" className="rounded-full p-1 text-slate-400 hover:bg-slate-200"><XCircle size={18} /></button>}
        </div>
        <button type="button" onClick={analyze} disabled={!url.trim() || state === "checking" || state === "downloading"} className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#2e6da6] px-4 font-bold text-white shadow-md shadow-blue-900/10 transition hover:bg-[#235682] disabled:cursor-not-allowed disabled:opacity-50">
          {state === "checking" ? <><LoaderCircle className="animate-spin" size={19} /> جارٍ تحليل الرابط...</> : <><Film size={19} /> تحليل الفيديو</>}
        </button>
        {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm leading-6 text-red-700">{error}</p>}
      </section>

      {state !== "idle" && state !== "checking" && state !== "error" && (
        <section className="overflow-hidden rounded-3xl border border-white bg-white/90 p-4 shadow-[0_8px_28px_rgba(46,109,166,0.07)] sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-extrabold text-slate-800">تفاصيل التنزيل</h2>
            {state === "done" && <span className="flex items-center gap-1 text-xs font-bold text-emerald-700"><CheckCircle2 size={16} /> اكتمل</span>}
          </div>
          {previewUrl && (
            <video src={previewUrl} controls playsInline preload="metadata" className="mb-4 aspect-video w-full rounded-2xl bg-slate-950" />
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-slate-50 p-3"><p className="text-xs text-slate-500">نوع الملف</p><p className="mt-1 text-sm font-bold text-slate-800">{isVideo ? contentType.split("/")[1]?.toUpperCase() : "فيديو"}</p></div>
            <div className="rounded-2xl bg-slate-50 p-3"><p className="text-xs text-slate-500">الحجم المتوقع</p><p className="mt-1 text-sm font-bold text-slate-800">{formatBytes(size)}</p></div>
          </div>

          <div className="mt-4 rounded-2xl border border-slate-100 p-4">
            <div className="mb-3 flex items-center gap-2"><Music2 size={18} className="text-[#4f8fc4]" /><h3 className="text-sm font-bold text-slate-800">الصوت</h3></div>
            <div className="space-y-3 text-sm">
              <label className="flex items-center gap-3 text-slate-700">
                <input type="radio" name="audio-mode" checked readOnly className="h-4 w-4 accent-[#2e6da6]" />
                الصوت الأصلي
                <span className="mr-auto text-xs text-emerald-700">متاح</span>
              </label>
              <label className="flex items-center gap-3 text-slate-400">
                <input type="radio" name="audio-mode" disabled className="h-4 w-4" />
                إزالة الموسيقى مع الحفاظ على الكلام
                <span className="mr-auto text-xs">قريبًا</span>
              </label>
            </div>
            <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-6 text-amber-800">خيار إزالة الموسيقى لن يُفعّل إلا بعد تجهيز معالجة صوتية فعلية واختبار جودتها؛ لن نكتفي بكتم الصوت.</p>
          </div>

          {state === "downloading" && (
            <div className="mt-4">
              <div className="mb-2 flex justify-between text-xs font-semibold text-slate-600"><span>جارٍ تنزيل الملف</span><span>{size ? `${progress}٪` : "جارٍ التنزيل"}</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#4f8fc4] transition-all" style={{ width: `${progress}%` }} /></div>
            </div>
          )}
          {state === "done" ? (
            <p className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-3 text-sm font-semibold text-emerald-800"><CheckCircle2 size={18} /> تم تجهيز التنزيل. تحقق من مجلد التنزيلات في جهازك.</p>
          ) : (
            <button type="button" onClick={download} disabled={state === "downloading"} className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#2e6da6] px-4 font-bold text-white transition hover:bg-[#235682] disabled:opacity-50">
              {state === "downloading" ? <><LoaderCircle className="animate-spin" size={19} /> جارٍ التنزيل...</> : <><ArrowDownToLine size={19} /> بدء تحميل الفيديو</>}
            </button>
          )}
        </section>
      )}

      <aside className="flex gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-4 text-xs leading-6 text-blue-900">
        <ShieldCheck className="mt-1 shrink-0" size={18} />
        <p>تدعم هذه النسخة روابط ملفات الفيديو المباشرة التي تسمح بالوصول من المتصفح. لا تتجاوز حماية المنصات أو قيود حقوق النشر، وقد تمنع بعض الخوادم التنزيل بسبب إعدادات CORS.</p>
      </aside>
    </main>
  );
}
