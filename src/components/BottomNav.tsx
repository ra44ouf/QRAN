import { NavLink } from "react-router-dom";
import { House, BookOpen, Search, Clock3, MoonStar, Settings2 } from "lucide-react";

const ITEMS = [
  { to: "/", label: "الرئيسية", icon: House, end: true },
  { to: "/quran", label: "القرآن", icon: BookOpen, end: false },
  { to: "/search", label: "البحث", icon: Search, end: false },
  { to: "/prayer-times", label: "المواقيت", icon: Clock3, end: false },
  { to: "/relaxation", label: "الراحة", icon: MoonStar, end: false },
  { to: "/settings", label: "الإعدادات", icon: Settings2, end: false },
];

export function BottomNav() {
  return (
    <nav
      className="bottom-nav-glass fixed bottom-0 inset-x-0 z-40 rounded-t-[1.4rem] md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      aria-label="التنقل الرئيسي"
    >
      <ul className="flex justify-around items-stretch px-1.5 pt-2 pb-1">
        {ITEMS.map(({ to, label, icon: Icon, end }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center gap-1 py-1.5 mx-0.5 rounded-2xl text-[10px] min-w-0 transition-all duration-200 ${
                  isActive ? "text-[#304B8E] font-bold" : "text-ink-muted"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className={`grid place-items-center w-10 h-7 rounded-xl transition-all duration-200 ${isActive ? "bg-[#304B8E]/10" : "bg-transparent"}`}>
                    <Icon size={21} strokeWidth={isActive ? 2.35 : 1.75} />
                  </span>
                  <span className="leading-4 whitespace-nowrap">{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const NAV_TINTS: Record<string, string> = {
  "/": "from-sky-400/30 to-sky-500/10 text-sky-600",
  "/quran": "from-emerald-400/30 to-emerald-500/10 text-emerald-600",
  "/search": "from-indigo-400/30 to-indigo-500/10 text-indigo-600",
  "/prayer-times": "from-teal-400/30 to-teal-500/10 text-teal-600",
  "/relaxation": "from-violet-400/30 to-violet-500/10 text-violet-600",
  "/settings": "from-amber-400/30 to-amber-500/10 text-amber-600",
};

export function SideNav() {
  return (
    <nav
      className="glass hidden md:flex md:flex-col gap-1.5 w-60 shrink-0 h-[calc(100vh-2rem)] sticky top-4 rounded-3xl p-4"
      aria-label="التنقل الرئيسي"
    >
      <div className="px-2 pb-3 mb-2 border-b border-divider">
        <div className="text-xl font-bold text-brand-600 tracking-tight">قُرآن</div>
        <div className="text-[10px] text-ink-muted tracking-[0.2em]">QURAN</div>
      </div>
      {ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            // Every item is a visibly-bounded glass pill at rest (not just
            // on hover) so it unmistakably reads as a clickable button
            // rather than a plain label in a dashboard-style list.
            `glass-btn flex items-center gap-3 px-3 py-2.5 rounded-2xl transition-all ${
              isActive
                ? "bg-brand-500! border-brand-500! text-white shadow-md"
                : "text-ink hover:shadow-md hover:-translate-y-0.5"
            }`
          }
        >
          {({ isActive }) => (
            <>
              <span
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-gradient-to-br ${
                  isActive ? "bg-white/20!" : NAV_TINTS[to]
                }`}
              >
                <Icon size={17} className={isActive ? "text-white" : undefined} />
              </span>
              <span className="font-medium text-sm">{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
