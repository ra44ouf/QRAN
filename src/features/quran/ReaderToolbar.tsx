import { Minus, Plus, Check } from "lucide-react";
import type { ReaderSettings, ReadingBackground } from "../../lib/types";

export const BACKGROUND_OPTIONS: { id: ReadingBackground; labelAr: string; swatch: string }[] = [
  { id: "pure-white", labelAr: "أبيض", swatch: "#ffffff" },
  { id: "warm-white", labelAr: "دافئ", swatch: "#fdfbf6" },
  { id: "ivory", labelAr: "عاجي", swatch: "#faf6ec" },
  { id: "snow-blue", labelAr: "ثلجي", swatch: "#f3f8fc" },
  { id: "pale-blue", labelAr: "أزرق فاتح", swatch: "#eef6fb" },
];

export function backgroundStyle(bg: ReadingBackground): React.CSSProperties {
  const found = BACKGROUND_OPTIONS.find((item) => item.id === bg);
  return { background: found?.swatch ?? "#faf6ec" };
}

export function ReaderToolbar({
  settings,
  onChange,
}: {
  settings: ReaderSettings;
  onChange: (next: ReaderSettings) => void;
}) {
  return (
    <div className="quran-toolbar">
      <div className="quran-font-control">
        <span className="quran-toolbar-label">حجم الخط</span>
        <div className="quran-font-actions">
          <button type="button" aria-label="تصغير الخط" disabled={settings.fontSizePx <= 20} onClick={() => onChange({ ...settings, fontSizePx: Math.max(20, settings.fontSizePx - 2), mode: "scroll" })}><Minus size={16} /></button>
          <strong>{settings.fontSizePx}</strong>
          <button type="button" aria-label="تكبير الخط" disabled={settings.fontSizePx >= 48} onClick={() => onChange({ ...settings, fontSizePx: Math.min(48, settings.fontSizePx + 2), mode: "scroll" })}><Plus size={16} /></button>
        </div>
      </div>
      <div className="quran-background-control">
        <span className="quran-toolbar-label">لون القراءة</span>
        <div className="quran-background-options">
          {BACKGROUND_OPTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              title={item.labelAr}
              aria-label={item.labelAr}
              aria-pressed={settings.background === item.id}
              onClick={() => onChange({ ...settings, background: item.id, mode: "scroll" })}
              style={{ background: item.swatch }}
            >
              {settings.background === item.id && <Check size={13} />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
