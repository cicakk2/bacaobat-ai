import { ArrowRight, History, Pill, Trash2 } from "lucide-react";
import type { HistoryItem } from "../types";

interface HistoryViewProps {
  items: HistoryItem[];
  onSelect: (item: HistoryItem) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onGoToScan: () => void;
}

function formatIndonesianDate(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(timestamp));
  } catch {
    return "";
  }
}

export function HistoryView({
  items,
  onSelect,
  onDelete,
  onClearAll,
  onGoToScan,
}: HistoryViewProps) {
  if (items.length === 0) {
    return (
      <section className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 text-center sm:p-8 hc:border-yellow-400 hc:bg-zinc-950">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0F4C81]/10 text-[#0F4C81] hc:bg-yellow-400 hc:text-black">
          <History className="h-8 w-8" aria-hidden="true" />
        </div>
        <h2 className="font-display mt-5 text-xl font-bold text-slate-900 sm:text-2xl hc:text-yellow-400">
          Belum Ada Riwayat Obat Tersimpan
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-base text-slate-700 sm:text-lg hc:text-white">
          Setiap kemasan obat atau resep yang berhasil Anda pindai akan tersimpan otomatis di perangkat ini agar mudah dibuka kembali tanpa perlu login.
        </p>
        <div className="mt-6">
          <button
            type="button"
            onClick={onGoToScan}
            className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F4C81] px-6 py-3 text-base font-bold text-white transition-colors hover:bg-[#0c3c66] sm:w-auto sm:text-lg hc:bg-yellow-400 hc:text-black hc:hover:bg-yellow-300"
          >
            <span>Mulai Pindai Obat Sekarang</span>
            <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl hc:text-yellow-400">
            Riwayat Obat Tersimpan
          </h2>
          <p className="mt-1 text-base text-slate-600 hc:text-white">
            Tersimpan aman secara lokal di browser perangkat ini ({items.length} catatan).
          </p>
        </div>

        <button
          type="button"
          onClick={onClearAll}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-red-300 bg-white px-4 py-2.5 text-base font-bold text-red-700 transition-colors hover:bg-red-50 sm:w-auto hc:border-white hc:bg-black hc:text-white hc:hover:bg-zinc-900"
        >
          <Trash2 className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>Hapus Semua Riwayat</span>
        </button>
      </div>

      <div className="grid gap-4 sm:gap-5 md:grid-cols-2">
        {items.map((item) => (
          <article
            key={item.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 hc:border-yellow-400 hc:bg-zinc-950"
          >
            <div className="flex items-start gap-3.5 sm:gap-4">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 sm:h-24 sm:w-24 hc:border-white hc:bg-black">
                {item.thumbnailUrl ? (
                  <img
                    src={item.thumbnailUrl}
                    alt={item.analysis.nama_obat}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-slate-400">
                    <Pill className="h-8 w-8" aria-hidden="true" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm font-medium text-slate-500 tabular-nums hc:text-yellow-400">
                  {formatIndonesianDate(item.timestamp)}
                </p>
                <h3 className="font-display break-words text-lg font-bold text-slate-900 sm:text-xl hc:text-white">
                  {item.analysis.nama_obat}
                </h3>
                <p className="break-words text-base font-semibold text-[#15803D] hc:text-yellow-300">
                  {item.analysis.aturan_pakai_besar}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-3 border-t border-slate-100 pt-4 sm:mt-5 hc:border-zinc-800">
              <button
                type="button"
                onClick={() => onSelect(item)}
                className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#0F4C81] px-4 py-2.5 text-base font-bold text-white transition-colors hover:bg-[#0c3c66] hc:bg-yellow-400 hc:text-black hc:hover:bg-yellow-300"
              >
                <span>Buka Penjelasan</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onDelete(item.id)}
                aria-label={`Hapus riwayat ${item.analysis.nama_obat}`}
                className="flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 text-base font-semibold text-slate-700 hover:bg-red-50 hover:text-red-700 hc:border-white hc:bg-black hc:text-white hc:hover:bg-zinc-900"
              >
                <Trash2 className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
