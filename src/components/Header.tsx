import { Contrast, History, ScanLine, Type as TypeIcon } from "lucide-react";

interface HeaderProps {
  activeTab: "scan" | "history";
  onChangeTab: (tab: "scan" | "history") => void;
  historyCount: number;
  largeText: boolean;
  onToggleLargeText: () => void;
  highContrast: boolean;
  onToggleHighContrast: () => void;
}

export function Header({
  activeTab,
  onChangeTab,
  historyCount,
  largeText,
  onToggleLargeText,
  highContrast,
  onToggleHighContrast,
}: HeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white md:sticky md:top-0 md:z-30 hc:border-yellow-400 hc:bg-black">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-3.5 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
        {/* Top Row on Mobile: Brand + Main Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 lg:flex-1">
          <button
            type="button"
            onClick={() => onChangeTab("scan")}
            className="font-display flex min-h-[44px] items-center gap-2 text-left text-lg font-extrabold tracking-tight text-[#0F4C81] whitespace-nowrap shrink-0 sm:text-xl hc:text-yellow-400"
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F4C81] text-white hc:bg-yellow-400 hc:text-black"
            >
              <ScanLine className="h-5 w-5" />
            </span>
            <span>BacaObat AI</span>
          </button>

          <nav
            aria-label="Navigasi utama"
            className="flex items-center gap-1.5 sm:gap-3"
          >
            <button
              type="button"
              onClick={() => onChangeTab("scan")}
              className={`min-h-[44px] rounded-xl px-3 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 sm:px-3.5 sm:text-base ${
                activeTab === "scan"
                  ? "bg-[#0F4C81] text-white hc:bg-yellow-400 hc:text-black"
                  : "text-slate-700 hover:bg-slate-100 hc:text-white hc:hover:bg-zinc-900"
              }`}
            >
              Pindai Obat
            </button>
            <button
              type="button"
              onClick={() => onChangeTab("history")}
              className={`flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 sm:px-3.5 sm:text-base ${
                activeTab === "history"
                  ? "bg-[#0F4C81] text-white hc:bg-yellow-400 hc:text-black"
                  : "text-slate-700 hover:bg-slate-100 hc:text-white hc:hover:bg-zinc-900"
              }`}
            >
              <History className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Riwayat{historyCount > 0 ? ` (${historyCount})` : ""}
              </span>
            </button>
          </nav>
        </div>

        {/* Accessibility Controls: 2-column grid on mobile, inline on desktop */}
        <div className="grid grid-cols-2 gap-2 lg:flex lg:items-center lg:shrink-0">
          <button
            type="button"
            aria-pressed={largeText}
            onClick={onToggleLargeText}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-center text-xs font-bold leading-tight transition-colors sm:px-3.5 sm:text-sm lg:whitespace-nowrap ${
              largeText
                ? "border-[#0F4C81] bg-[#0F4C81] text-white hc:border-yellow-400 hc:bg-yellow-400 hc:text-black"
                : "border-slate-300 bg-[#F8FAFC] text-slate-900 hover:bg-slate-100 hc:border-white hc:bg-zinc-950 hc:text-white hc:hover:bg-zinc-900"
            }`}
          >
            <TypeIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Perbesar Teks (A+)</span>
          </button>

          <button
            type="button"
            aria-pressed={highContrast}
            onClick={onToggleHighContrast}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-center text-xs font-bold leading-tight transition-colors sm:px-3.5 sm:text-sm lg:whitespace-nowrap ${
              highContrast
                ? "border-yellow-400 bg-yellow-400 text-black"
                : "border-slate-300 bg-[#F8FAFC] text-slate-900 hover:bg-slate-100"
            }`}
          >
            <Contrast className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Kontras Tinggi</span>
          </button>
        </div>
      </div>
    </header>
  );
}
