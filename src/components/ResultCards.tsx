import {
  AlertTriangle,
  Archive,
  Camera,
  CheckCircle2,
  ClipboardList,
  Info,
  Pill,
  ShieldAlert,
  Square,
  Volume2,
} from "lucide-react";
import type { AnalysisResult } from "../types";

interface ResultCardsProps {
  result: AnalysisResult;
  onRetakePhoto: () => void;
  speech: {
    isSupported: boolean;
    speakingId: string | null;
    isSpeaking: boolean;
    speak: (id: string, text: string) => void;
    stop: () => void;
  };
}

export function ResultCards({ result, onRetakePhoto, speech }: ResultCardsProps) {
  if (result.status === "BUTUH_FOTO_ULANG") {
    return (
      <div className="space-y-5">
        <section
          aria-live="polite"
          className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 sm:p-6 hc:border-yellow-400 hc:bg-zinc-950"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-900 hc:bg-yellow-400 hc:text-black">
              <Camera className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1 space-y-3">
              <h2 className="font-display text-xl font-bold text-slate-900 sm:text-2xl hc:text-yellow-400">
                Foto Belum Terbaca Jelas
              </h2>
              <p className="text-base leading-relaxed text-slate-800 sm:text-lg hc:text-white">
                {result.pesan_status ||
                  "Maaf, tulisan pada foto terlihat buram, terlalu gelap, atau bukan kemasan obat. Mohon foto ulang di tempat yang terang dan dekatkan kamera ke tulisan aturan pakai."}
              </p>
              <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap">
                <button
                  type="button"
                  onClick={onRetakePhoto}
                  className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#0F4C81] px-5 py-3 text-base font-bold text-white transition-colors hover:bg-[#0c3c66] sm:w-auto sm:text-lg hc:bg-yellow-400 hc:text-black hc:hover:bg-yellow-300"
                >
                  <Camera className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>Unggah atau Foto Ulang</span>
                </button>
                {speech.isSupported && (
                  <button
                    type="button"
                    onClick={() =>
                      speech.speak(
                        "retake",
                        result.pesan_status ||
                          "Maaf, foto belum terbaca jelas. Mohon foto ulang di tempat yang terang."
                      )
                    }
                    className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-base font-bold text-slate-900 hover:bg-slate-50 sm:w-auto hc:border-white hc:bg-black hc:text-white hc:hover:bg-zinc-900"
                  >
                    <Volume2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>
                      {speech.speakingId === "retake"
                        ? "Hentikan Suara"
                        : "Dengarkan Panduan"}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 text-base text-slate-700 sm:p-5 hc:border-white hc:bg-zinc-950 hc:text-white">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-1 h-5 w-5 shrink-0 text-[#0F4C81] hc:text-yellow-400" aria-hidden="true" />
            <p className="min-w-0 flex-1 break-words">
              {result.disclaimer_medis ||
                "Informasi dari BacaObat AI bersifat membantu pembacaan dan bukan pengganti saran dokter atau apoteker."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const card1AudioText = `Nama obat: ${result.nama_obat}. Kegunaan utama: ${result.kegunaan_utama}. Aturan pakai: ${result.aturan_pakai_besar}.`;
  const card2AudioText =
    result.peringatan_dan_pantangan.length > 0
      ? `Peringatan dan pantangan penting: ${result.peringatan_dan_pantangan.join(". ")}`
      : "Tidak ada pantangan khusus yang tercantum pada label.";
  const card3AudioText = [
    result.detail_cara_minum.length > 0
      ? `Detail cara minum: ${result.detail_cara_minum.join(". ")}`
      : "",
    result.efek_samping_umum.length > 0
      ? `Efek samping yang wajar terjadi: ${result.efek_samping_umum.join(". ")}`
      : "",
    result.cara_penyimpanan
      ? `Cara penyimpanan: ${result.cara_penyimpanan}`
      : "",
  ]
    .filter(Boolean)
    .join(". ");

  return (
    <div className="w-full min-w-0 space-y-5 sm:space-y-6" aria-live="polite">
      {/* Global Voice Control Bar */}
      <section className="w-full min-w-0 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 sm:p-5 hc:border-yellow-400 hc:bg-zinc-950">
        <div className="flex flex-col gap-4">
          <div className="min-w-0 space-y-1">
            <p className="font-display [overflow-wrap:anywhere] text-lg font-bold text-slate-900 hc:text-yellow-400">
              Pembaca Suara Bahasa Indonesia
            </p>
            <p className="[overflow-wrap:anywhere] text-base text-slate-600 hc:text-white">
              {speech.isSpeaking
                ? "Sedang membacakan informasi dengan suara perlahan dan jelas..."
                : "Tekan tombol di bawah untuk mendengarkan seluruh penjelasan."}
            </p>
          </div>

          {speech.isSupported ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={() => speech.speak("full", result.naskah_suara || card1AudioText)}
                className={`flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-xl px-4 py-3 text-center text-base font-bold leading-snug transition-colors sm:w-auto sm:flex-1 sm:px-5 sm:text-lg ${
                  speech.speakingId === "full"
                    ? "bg-[#15803D] text-white hc:bg-yellow-300 hc:text-black"
                    : "bg-[#0F4C81] text-white hover:bg-[#0c3c66] hc:bg-yellow-400 hc:text-black hc:hover:bg-yellow-300"
                }`}
              >
                <Volume2 className="h-6 w-6 shrink-0" aria-hidden="true" />
                <span>Dengarkan Penjelasan Suara</span>
              </button>

              <button
                type="button"
                onClick={speech.stop}
                disabled={!speech.isSpeaking}
                className={`flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-center text-base font-bold leading-snug transition-colors sm:w-auto sm:px-5 sm:text-lg ${
                  speech.isSpeaking
                    ? "border-red-700 bg-red-700 text-white hover:bg-red-800 hc:border-white hc:bg-white hc:text-black"
                    : "cursor-not-allowed border-slate-300 bg-white text-slate-400 hc:border-zinc-700 hc:bg-black hc:text-zinc-600"
                }`}
              >
                <Square className="h-5 w-5 shrink-0 fill-current" aria-hidden="true" />
                <span>Hentikan Suara</span>
              </button>
            </div>
          ) : (
            <p className="text-base font-medium text-slate-600 hc:text-yellow-400">
              Browser Anda belum mendukung fitur pembaca suara.
            </p>
          )}
        </div>
      </section>

      {/* Kartu 1: Utama (Sorotan Kuning / Hijau Lembut) */}
      <article className="w-full min-w-0 rounded-2xl border-2 border-[#BBF7D0] bg-[#F0FDF4] p-4 sm:p-7 hc:border-yellow-400 hc:bg-zinc-950">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#15803D] text-white hc:bg-yellow-400 hc:text-black"
            >
              <Pill className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#15803D] hc:text-yellow-400">
                Informasi Utama Obat
              </p>
              <h2 className="font-display [overflow-wrap:anywhere] text-2xl font-extrabold text-slate-900 sm:text-3xl hc:text-white">
                {result.nama_obat}
              </h2>
            </div>
          </div>

          {speech.isSupported && (
            <button
              type="button"
              onClick={() => speech.speak("card-1", card1AudioText)}
              aria-label="Dengarkan Informasi Utama Obat"
              className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-bold transition-colors sm:w-auto sm:shrink-0 ${
                speech.speakingId === "card-1"
                  ? "border-[#15803D] bg-[#15803D] text-white hc:border-yellow-400 hc:bg-yellow-400 hc:text-black"
                  : "border-slate-300 bg-white text-slate-900 hover:bg-slate-50 hc:border-yellow-400 hc:bg-black hc:text-yellow-400 hc:hover:bg-zinc-900"
              }`}
            >
              <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{speech.speakingId === "card-1" ? "Berhenti" : "Dengar Bagian Ini"}</span>
            </button>
          )}
        </div>

        <p className="mt-4 [overflow-wrap:anywhere] text-base leading-relaxed text-slate-800 sm:text-lg hc:text-white">
          {result.kegunaan_utama}
        </p>

        {/* Aturan Pakai Besar */}
        <div className="mt-5 w-full min-w-0 rounded-xl border border-[#FDE047] bg-[#FEFCE8] p-4 sm:mt-6 sm:p-5 hc:border-yellow-400 hc:bg-black">
          <div className="flex items-center gap-2 text-sm font-bold text-[#854D0E] hc:text-yellow-400">
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Aturan Pakai Utama</span>
          </div>
          <p className="font-display mt-2 [overflow-wrap:anywhere] text-xl font-extrabold leading-snug text-slate-900 sm:text-3xl tabular-nums hc:text-yellow-400">
            {result.aturan_pakai_besar}
          </p>
        </div>
      </article>

      {/* Kartu 2: Peringatan Penting (Sorotan Merah Lembut) */}
      <article className="w-full min-w-0 rounded-2xl border-2 border-[#FECACA] bg-[#FEF2F2] p-4 sm:p-7 hc:border-white hc:bg-zinc-950">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-700 text-white hc:bg-yellow-400 hc:text-black"
            >
              <AlertTriangle className="h-6 w-6" />
            </span>
            <h3 className="font-display min-w-0 flex-1 [overflow-wrap:anywhere] text-xl font-bold text-red-950 sm:text-2xl hc:text-yellow-400">
              Peringatan &amp; Pantangan Penting
            </h3>
          </div>

          {speech.isSupported && (
            <button
              type="button"
              onClick={() => speech.speak("card-2", card2AudioText)}
              aria-label="Dengarkan Peringatan dan Pantangan"
              className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-bold transition-colors sm:w-auto sm:shrink-0 ${
                speech.speakingId === "card-2"
                  ? "border-red-700 bg-red-700 text-white hc:border-yellow-400 hc:bg-yellow-400 hc:text-black"
                  : "border-red-300 bg-white text-red-900 hover:bg-red-50 hc:border-yellow-400 hc:bg-black hc:text-yellow-400 hc:hover:bg-zinc-900"
              }`}
            >
              <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{speech.speakingId === "card-2" ? "Berhenti" : "Dengar Bagian Ini"}</span>
            </button>
          )}
        </div>

        <ul className="mt-4 space-y-3 text-base text-red-950 sm:text-lg hc:text-white">
          {result.peringatan_dan_pantangan.map((item, idx) => (
            <li key={idx} className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="mt-2.5 h-2.5 w-2.5 shrink-0 rounded-full bg-red-700 hc:bg-yellow-400"
              />
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{item}</span>
            </li>
          ))}
        </ul>
      </article>

      {/* Kartu 3: Info Tambahan */}
      <article className="w-full min-w-0 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 sm:p-7 hc:border-white hc:bg-zinc-950">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F4C81] text-white hc:bg-yellow-400 hc:text-black"
            >
              <ClipboardList className="h-6 w-6" />
            </span>
            <h3 className="font-display min-w-0 flex-1 [overflow-wrap:anywhere] text-xl font-bold text-slate-900 sm:text-2xl hc:text-yellow-400">
              Panduan Minum &amp; Info Tambahan
            </h3>
          </div>

          {speech.isSupported && (
            <button
              type="button"
              onClick={() => speech.speak("card-3", card3AudioText)}
              aria-label="Dengarkan Panduan Minum dan Info Tambahan"
              className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-bold transition-colors sm:w-auto sm:shrink-0 ${
                speech.speakingId === "card-3"
                  ? "border-[#0F4C81] bg-[#0F4C81] text-white hc:border-yellow-400 hc:bg-yellow-400 hc:text-black"
                  : "border-slate-300 bg-white text-slate-900 hover:bg-slate-50 hc:border-yellow-400 hc:bg-black hc:text-yellow-400 hc:hover:bg-zinc-900"
              }`}
            >
              <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{speech.speakingId === "card-3" ? "Berhenti" : "Dengar Bagian Ini"}</span>
            </button>
          )}
        </div>

        <div className="mt-5 space-y-5 sm:mt-6 sm:space-y-6">
          {/* Detail Cara Minum */}
          <div>
            <h4 className="font-display text-lg font-bold text-slate-900 hc:text-yellow-400">
              Langkah Cara Minum
            </h4>
            <ol className="mt-3 space-y-3 text-base text-slate-800 sm:text-lg hc:text-white">
              {result.detail_cara_minum.map((step, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0F4C81] text-sm font-bold text-white tabular-nums hc:bg-yellow-400 hc:text-black">
                    {idx + 1}
                  </span>
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <hr className="border-slate-200 hc:border-zinc-700" />

          {/* Efek Samping Umum */}
          <div>
            <h4 className="font-display flex items-center gap-2 text-lg font-bold text-slate-900 hc:text-yellow-400">
              <Info className="h-5 w-5 shrink-0 text-[#0F4C81] hc:text-yellow-400" aria-hidden="true" />
              <span>Efek Samping yang Wajar Terjadi</span>
            </h4>
            <ul className="mt-3 space-y-2 text-base text-slate-800 sm:text-lg hc:text-white">
              {result.efek_samping_umum.map((effect, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-slate-500 hc:bg-yellow-400"
                  />
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{effect}</span>
                </li>
              ))}
            </ul>
          </div>

          <hr className="border-slate-200 hc:border-zinc-700" />

          {/* Cara Penyimpanan */}
          <div>
            <h4 className="font-display flex items-center gap-2 text-lg font-bold text-slate-900 hc:text-yellow-400">
              <Archive className="h-5 w-5 shrink-0 text-[#0F4C81] hc:text-yellow-400" aria-hidden="true" />
              <span>Cara Penyimpanan</span>
            </h4>
            <p className="mt-2 [overflow-wrap:anywhere] text-base text-slate-800 sm:text-lg hc:text-white">
              {result.cara_penyimpanan}
            </p>
          </div>
        </div>
      </article>

      {/* Banner Disclaimer */}
      <aside
        aria-label="Pengingat Keamanan Medis"
        className="w-full min-w-0 rounded-2xl border border-slate-300 bg-white p-4 text-base leading-relaxed text-slate-700 sm:p-5 hc:border-yellow-400 hc:bg-black hc:text-white"
      >
        <div className="flex items-start gap-3">
          <ShieldAlert
            className="mt-1 h-6 w-6 shrink-0 text-[#0F4C81] hc:text-yellow-400"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="font-display font-bold text-slate-900 hc:text-yellow-400">
              Pengingat Keamanan Medis
            </p>
            <p className="mt-1 [overflow-wrap:anywhere]">
              {result.disclaimer_medis ||
                "Informasi ini dihasilkan untuk membantu membaca kemasan obat dengan lebih mudah dan bukan pengganti saran, diagnosis, atau resep dokter maupun apoteker."}
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
