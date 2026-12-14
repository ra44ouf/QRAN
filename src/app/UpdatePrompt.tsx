import { useRegisterSW } from "virtual:pwa-register/react";
import { RefreshCw, CheckCircle2, X, Download } from "lucide-react";

export function UpdatePrompt() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (registration) {
        setInterval(() => void registration.update(), 60 * 60 * 1000);
      }
    },
  });

  if (!offlineReady && !needRefresh) return null;

  function close() {
    setOfflineReady(false);
    setNeedRefresh(false);
  }

  return (
    <div className="qran-update-overlay" role="presentation">
      <section
        className="qran-update-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="qran-update-title"
        aria-describedby="qran-update-description"
        dir="rtl"
      >
        <button
          type="button"
          onClick={close}
          aria-label="إغلاق"
          className="qran-update-close"
        >
          <X size={19} />
        </button>

        <div className={`qran-update-icon ${needRefresh ? "is-update" : "is-ready"}`}>
          {needRefresh ? <RefreshCw size={29} /> : <CheckCircle2 size={29} />}
        </div>

        <span className="qran-update-eyebrow">QRAN GOLD</span>
        <h2 id="qran-update-title">
          {needRefresh ? "تحديث جديد جاهز" : "التطبيق جاهز للعمل دون إنترنت"}
        </h2>
        <p id="qran-update-description">
          {needRefresh
            ? "يتوفر إصدار جديد من القرآن الذهبي. حدّث التطبيق للاستفادة من التحسينات والإصلاحات الأخيرة."
            : "تم تجهيز التطبيق للاستخدام دون اتصال بالإنترنت، ويمكنك متابعة القراءة في أي وقت."}
        </p>

        <div className="qran-update-actions">
          {needRefresh ? (
            <>
              <button
                type="button"
                onClick={() => void updateServiceWorker(true)}
                className="qran-update-primary"
              >
                <Download size={17} />
                تحديث الآن
              </button>
              <button type="button" onClick={close} className="qran-update-later">
                لاحقًا
              </button>
            </>
          ) : (
            <button type="button" onClick={close} className="qran-update-primary">
              <CheckCircle2 size={17} />
              متابعة الاستخدام
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
