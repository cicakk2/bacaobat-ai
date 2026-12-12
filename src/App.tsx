import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpenCheck,
  Camera,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Loader2,
  RefreshCw,
  RotateCcw,
  Upload,
} from "lucide-react";
import { FollowUpQA } from "./components/FollowUpQA";
import { Header } from "./components/Header";
import { HistoryView } from "./components/HistoryView";
import { ResultCards } from "./components/ResultCards";
import { DEMO_SAMPLES, fetchAssetAsBase64 } from "./data/demoSamples";
import { useSpeech } from "./hooks/useSpeech";
import type { AnalysisResult, FollowUpItem, HistoryItem } from "./types";
import {
  createThumbnailDataUrl,
  fileToBase64,
  loadHistory,
  loadPrefs,
  saveHistoryList,
  savePrefs,
} from "./utils/storage";

export default function App() {
  const [prefs, setPrefs] = useState(() => loadPrefs());
  const [activeTab, setActiveTab] = useState<"scan" | "history">("scan");
  const [history, setHistory] = useState<HistoryItem[]>(() => loadHistory());

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [currentImageBase64, setCurrentImageBase64] = useState<string>("");
  const [currentMimeType, setCurrentMimeType] = useState<string>("image/jpeg");
  const [sourceLabel, setSourceLabel] = useState<string>("Foto Kemasan");
  const [mobilePreviewExpanded, setMobilePreviewExpanded] = useState(false);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [followUps, setFollowUps] = useState<FollowUpItem[]>([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const resultSectionRef = useRef<HTMLDivElement | null>(null);

  const speech = useSpeech();

  // Sync accessibility classes on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (prefs.largeText) {
      root.classList.add("a11y-large");
    } else {
      root.classList.remove("a11y-large");
    }
    if (prefs.highContrast) {
      root.classList.add("hc");
    } else {
      root.classList.remove("hc");
    }
    savePrefs(prefs);
  }, [prefs]);

  const scrollToWorkspace = () => {
    setTimeout(() => {
      resultSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 80);
  };

  const runAnalysis = async (
    base64: string,
    mimeType: string,
    dataUrlForPreview: string,
    label: string
  ) => {
    speech.stop();
    setActiveTab("scan");
    setPreviewUrl(dataUrlForPreview);
    setCurrentImageBase64(base64);
    setCurrentMimeType(mimeType);
    setSourceLabel(label);
    setMobilePreviewExpanded(false);
    setErrorMsg(null);
    setAnalysisResult(null);
    setFollowUps([]);
    setIsAnalyzing(true);
    scrollToWorkspace();

    try {
      const response = await fetch("/api/analyze-medicine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64, mimeType }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.error ||
            "Maaf, gambar gagal dibaca oleh layanan AI. Silakan coba lagi."
        );
      }

      const result = data as AnalysisResult;
      setAnalysisResult(result);

      if (result.status === "SUKSES") {
        const thumbnailUrl = await createThumbnailDataUrl(dataUrlForPreview);
        const newEntry: HistoryItem = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: Date.now(),
          thumbnailUrl,
          sourceLabel: label,
          analysis: result,
        };
        setHistory((prev) => {
          const updated = [newEntry, ...prev].slice(0, 15);
          saveHistoryList(updated);
          return updated;
        });
      }

      scrollToWorkspace();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Terjadi gangguan koneksi saat membaca foto obat Anda."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type.toLowerCase())) {
      setErrorMsg(
        "Format gambar belum didukung. Mohon pilih foto berformat JPG, PNG, atau WebP."
      );
      return;
    }

    try {
      const { base64, mimeType, dataUrl } = await fileToBase64(file);
      await runAnalysis(base64, mimeType, dataUrl, file.name || "Foto Obat");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Gambar tidak dapat diproses. Silakan pilih foto lain."
      );
    }
  };

  const handleDemoClick = async (sampleId: string) => {
    const sample = DEMO_SAMPLES.find((s) => s.id === sampleId);
    if (!sample) return;

    try {
      setErrorMsg(null);
      const { base64, mimeType, dataUrl } = await fetchAssetAsBase64(
        sample.imageUrl
      );
      await runAnalysis(base64, mimeType, dataUrl, sample.title);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Gagal memuat gambar contoh. Silakan coba lagi."
      );
    }
  };

  const handleResetScan = () => {
    speech.stop();
    setPreviewUrl(null);
    setCurrentImageBase64("");
    setAnalysisResult(null);
    setFollowUps([]);
    setErrorMsg(null);
    setMobilePreviewExpanded(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  const handleSelectHistory = (item: HistoryItem) => {
    speech.stop();
    const commaIdx = item.thumbnailUrl.indexOf(",");
    const base64 =
      commaIdx !== -1 ? item.thumbnailUrl.slice(commaIdx + 1) : "";
    setPreviewUrl(item.thumbnailUrl);
    setCurrentImageBase64(base64);
    setCurrentMimeType("image/jpeg");
    setSourceLabel(item.sourceLabel);
    setMobilePreviewExpanded(false);
    setAnalysisResult(item.analysis);
    setFollowUps([]);
    setErrorMsg(null);
    setActiveTab("scan");
    scrollToWorkspace();
  };

  const handleDeleteHistory = (id: string) => {
    setHistory((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      saveHistoryList(updated);
      return updated;
    });
  };

  const handleClearAllHistory = () => {
    setHistory([]);
    saveHistoryList([]);
  };

  const hasWorkspaceContent =
    Boolean(previewUrl) || isAnalyzing || Boolean(analysisResult) || Boolean(errorMsg);

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-white text-slate-900 hc:bg-black hc:text-white">
      <Header
        activeTab={activeTab}
        onChangeTab={(tab) => {
          speech.stop();
          setActiveTab(tab);
        }}
        historyCount={history.length}
        largeText={prefs.largeText}
        onToggleLargeText={() =>
          setPrefs((p) => ({ ...p, largeText: !p.largeText }))
        }
        highContrast={prefs.highContrast}
        onToggleHighContrast={() =>
          setPrefs((p) => ({ ...p, highContrast: !p.highContrast }))
        }
      />

      {/* Hidden inputs for gallery/file upload and direct mobile camera */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label="Unggah file gambar obat"
        onChange={(e) => handleFileSelected(e.target.files?.[0])}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="sr-only"
        aria-label="Ambil foto menggunakan kamera"
        onChange={(e) => handleFileSelected(e.target.files?.[0])}
      />

      <main className="mx-auto w-full max-w-6xl px-3.5 py-5 sm:px-6 sm:py-10">
        {activeTab === "history" ? (
          <HistoryView
            items={history}
            onSelect={handleSelectHistory}
            onDelete={handleDeleteHistory}
            onClearAll={handleClearAllHistory}
            onGoToScan={() => setActiveTab("scan")}
          />
        ) : (
          <div className="w-full min-w-0 space-y-8 sm:space-y-10">
            {/* Hero & Primary Action Panel */}
            <section className="w-full min-w-0 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 sm:p-9 hc:border-yellow-400 hc:bg-zinc-950">
              <div className="max-w-4xl space-y-4">
                <h1 className="font-display [overflow-wrap:anywhere] text-2xl font-extrabold leading-tight text-slate-900 text-balance sm:text-4xl hc:text-yellow-400">
                  Foto Kemasan Obat atau Resep, Biar Kami Bacakan &amp; Jelaskan dengan Bahasa Sederhana.
                </h1>
                <p className="text-base leading-relaxed text-slate-700 sm:text-lg hc:text-white">
                  Dirancang khusus untuk lansia dan keluarga. Unggah foto botol obat, strip tablet, atau resep dokter untuk melihat aturan pakai berukuran besar dan mendengarkan penjelasan suara Bahasa Indonesia.
                </p>

                {/* Primary Upload / Camera Buttons */}
                <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap">
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() => fileInputRef.current?.click()}
                    className="flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#0F4C81] px-4 py-3.5 text-center text-base font-bold leading-snug text-white transition-colors hover:bg-[#0c3c66] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-7 sm:py-4 sm:text-lg hc:bg-yellow-400 hc:text-black hc:hover:bg-yellow-300"
                  >
                    <Upload className="h-6 w-6 shrink-0" aria-hidden="true" />
                    <span>Ambil Foto / Unggah Gambar</span>
                  </button>

                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() => cameraInputRef.current?.click()}
                    className="flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-xl border-2 border-[#0F4C81] bg-white px-4 py-3.5 text-center text-base font-bold leading-snug text-[#0F4C81] transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-6 sm:py-4 sm:text-lg hc:border-white hc:bg-black hc:text-white hc:hover:bg-zinc-900"
                  >
                    <Camera className="h-6 w-6 shrink-0" aria-hidden="true" />
                    <span>Buka Kamera Langsung</span>
                  </button>

                  {hasWorkspaceContent && (
                    <button
                      type="button"
                      disabled={isAnalyzing}
                      onClick={handleResetScan}
                      className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-base font-bold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-60 sm:w-auto sm:py-4 hc:border-zinc-500 hc:bg-black hc:text-white hc:hover:bg-zinc-900"
                    >
                      <RotateCcw className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <span>Mulai Baru</span>
                    </button>
                  )}
                </div>

                <p className="text-sm text-slate-600 hc:text-zinc-300">
                  Mendukung format gambar JPG, PNG, dan WebP. Tanpa login, tanpa biaya.
                </p>
              </div>
            </section>

            {/* Active Workspace: Preview + Loading / Error / Result Cards */}
            {hasWorkspaceContent && (
              <section
                ref={resultSectionRef}
                aria-label="Hasil Pembacaan Obat"
                className="grid w-full min-w-0 grid-cols-1 items-start gap-5 sm:gap-8 lg:grid-cols-12"
              >
                {/* Compact Mobile Image Preview Bar (visible on < lg) */}
                {previewUrl && (
                  <div className="w-full min-w-0 lg:hidden">
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 hc:border-yellow-400 hc:bg-zinc-950">
                      <div className="flex items-center gap-3">
                        <img
                          src={previewUrl}
                          alt={`Pratinjau ${sourceLabel}`}
                          referrerPolicy="no-referrer"
                          className="h-16 w-16 shrink-0 rounded-xl border border-slate-200 bg-white object-cover hc:border-white hc:bg-black"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-display text-base font-bold text-slate-900 hc:text-yellow-400">
                            Foto Obat yang Dipilih
                          </p>
                          <p className="truncate text-sm text-slate-600 hc:text-white">
                            {sourceLabel}
                          </p>
                        </div>
                      </div>

                      {mobilePreviewExpanded && (
                        <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white hc:border-white hc:bg-black">
                          <img
                            src={previewUrl}
                            alt={`Foto penuh ${sourceLabel}`}
                            referrerPolicy="no-referrer"
                            className="max-h-[260px] w-full object-contain"
                          />
                        </div>
                      )}

                      <div className="mt-3 grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setMobilePreviewExpanded((v) => !v)}
                          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 hover:bg-slate-50 hc:border-white hc:bg-black hc:text-white"
                        >
                          {mobilePreviewExpanded ? (
                            <>
                              <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>Tutup Foto</span>
                            </>
                          ) : (
                            <>
                              <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>Lihat Foto</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={isAnalyzing}
                          onClick={() => fileInputRef.current?.click()}
                          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 hover:bg-slate-50 disabled:opacity-50 hc:border-yellow-400 hc:bg-black hc:text-yellow-400"
                        >
                          <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>Ganti Foto</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Desktop Left Column: Sticky Uploaded Image Preview */}
                {previewUrl && (
                  <div className="hidden min-w-0 space-y-4 lg:sticky lg:top-24 lg:col-span-5 lg:block">
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 hc:border-yellow-400 hc:bg-zinc-950">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <h2 className="font-display shrink-0 text-lg font-bold text-slate-900 hc:text-yellow-400">
                          Pratinjau Gambar
                        </h2>
                        <span className="min-w-0 truncate text-sm font-medium text-slate-600 hc:text-white">
                          {sourceLabel}
                        </span>
                      </div>
                      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white hc:border-white hc:bg-black">
                        <img
                          src={previewUrl}
                          alt={`Pratinjau ${sourceLabel}`}
                          referrerPolicy="no-referrer"
                          className="max-h-[420px] w-full object-contain"
                        />
                      </div>
                      <div className="mt-4 flex flex-wrap gap-3">
                        <button
                          type="button"
                          disabled={isAnalyzing}
                          onClick={() => fileInputRef.current?.click()}
                          className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base font-bold text-slate-900 hover:bg-slate-50 disabled:opacity-50 hc:border-yellow-400 hc:bg-black hc:text-yellow-400 hc:hover:bg-zinc-900"
                        >
                          <ImagePlus className="h-5 w-5 shrink-0" aria-hidden="true" />
                          <span>Ganti Foto</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Right / Main Column: Loading / Error / Structured Result + Q&A */}
                <div
                  className={`w-full min-w-0 space-y-5 sm:space-y-6 ${
                    previewUrl ? "lg:col-span-7" : "lg:col-span-12"
                  }`}
                >
                  {isAnalyzing && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="w-full min-w-0 rounded-2xl border-2 border-[#0F4C81]/30 bg-[#F8FAFC] p-5 text-center sm:p-8 hc:border-yellow-400 hc:bg-zinc-950"
                    >
                      <Loader2
                        className="mx-auto h-11 w-11 animate-spin text-[#0F4C81] sm:h-12 sm:w-12 hc:text-yellow-400"
                        aria-hidden="true"
                      />
                      <h2 className="font-display mt-4 [overflow-wrap:anywhere] text-xl font-bold text-slate-900 sm:mt-5 sm:text-2xl hc:text-yellow-400">
                        Sedang membaca kemasan obat Anda, mohon tunggu sebentar...
                      </h2>
                      <p className="mt-2 [overflow-wrap:anywhere] text-base text-slate-600 sm:text-lg hc:text-white">
                        Kami sedang merangkum nama obat, aturan minum, dan peringatan pentingnya ke dalam bahasa yang mudah dipahami.
                      </p>
                    </div>
                  )}

                  {errorMsg && !isAnalyzing && (
                    <div
                      role="alert"
                      className="w-full min-w-0 rounded-2xl border-2 border-red-300 bg-red-50 p-4 sm:p-6 hc:border-yellow-400 hc:bg-zinc-950"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
                        <AlertCircle
                          className="h-7 w-7 shrink-0 text-red-700 sm:mt-1 hc:text-yellow-400"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1 space-y-3 sm:space-y-4">
                          <h2 className="font-display [overflow-wrap:anywhere] text-xl font-bold text-red-950 sm:text-2xl hc:text-yellow-400">
                            Kendala Saat Membaca Gambar
                          </h2>
                          <p className="[overflow-wrap:anywhere] text-base text-red-900 sm:text-lg hc:text-white">
                            {errorMsg}
                          </p>
                          {currentImageBase64 && (
                            <button
                              type="button"
                              onClick={() =>
                                runAnalysis(
                                  currentImageBase64,
                                  currentMimeType,
                                  previewUrl || "",
                                  sourceLabel
                                )
                              }
                              className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F4C81] px-5 py-3 text-base font-bold text-white hover:bg-[#0c3c66] sm:w-auto hc:bg-yellow-400 hc:text-black hc:hover:bg-yellow-300"
                            >
                              <RefreshCw className="h-5 w-5 shrink-0" aria-hidden="true" />
                              <span>Coba Baca Lagi</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {analysisResult && !isAnalyzing && (
                    <>
                      <ResultCards
                        result={analysisResult}
                        onRetakePhoto={() => fileInputRef.current?.click()}
                        speech={speech}
                      />

                      {analysisResult.status === "SUKSES" && (
                        <FollowUpQA
                          imageBase64={currentImageBase64}
                          mimeType={currentMimeType}
                          analysis={analysisResult}
                          items={followUps}
                          onAddItem={(item) =>
                            setFollowUps((prev) => [...prev, item])
                          }
                          speech={speech}
                        />
                      )}
                    </>
                  )}
                </div>
              </section>
            )}

            {/* 3 Quick Demo Samples */}
            <section aria-labelledby="demo-heading" className="w-full min-w-0 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2
                    id="demo-heading"
                    className="font-display flex items-start gap-2.5 text-xl font-extrabold text-slate-900 sm:items-center sm:text-2xl hc:text-yellow-400"
                  >
                    <BookOpenCheck
                      className="mt-1 h-6 w-6 shrink-0 text-[#15803D] sm:mt-0 hc:text-yellow-400"
                      aria-hidden="true"
                    />
                    <span className="[overflow-wrap:anywhere]">Coba Langsung dengan Contoh Demo</span>
                  </h2>
                  <p className="mt-1 text-base text-slate-600 sm:text-lg hc:text-white">
                    Tidak perlu mencari foto obat. Tekan salah satu contoh di bawah untuk langsung mencoba pembacaan AI.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-3">
                {DEMO_SAMPLES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() => handleDemoClick(sample.id)}
                    className="group flex w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left transition-colors hover:border-[#0F4C81] hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-60 hc:border-yellow-400 hc:bg-zinc-950 hc:hover:bg-zinc-900"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden border-b border-slate-200 bg-slate-100 hc:border-yellow-400 hc:bg-black">
                      <img
                        src={sample.imageUrl}
                        alt={sample.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    </div>
                    <div className="flex w-full min-w-0 flex-1 flex-col justify-between p-4 sm:p-5">
                      <div className="min-w-0">
                        <h3 className="font-display [overflow-wrap:anywhere] text-lg font-bold text-slate-900 group-hover:text-[#0F4C81] hc:text-yellow-400 hc:group-hover:text-yellow-300">
                          {sample.title}
                        </h3>
                        <p className="mt-1.5 [overflow-wrap:anywhere] text-base text-slate-600 hc:text-white">
                          {sample.subtitle}
                        </p>
                      </div>
                      <span className="mt-4 inline-flex min-h-[44px] items-center font-bold text-[#0F4C81] underline decoration-2 underline-offset-4 hc:text-yellow-400">
                        Coba Baca Sampel Ini →
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>

      <footer className="mt-12 border-t border-slate-200 bg-[#F8FAFC] py-6 hc:border-yellow-400 hc:bg-black">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 text-base text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6 hc:text-white">
          <p className="font-semibold text-slate-800 hc:text-yellow-400">
            BacaObat AI — Asisten Aksesibilitas Informasi Kesehatan
          </p>
          <p>
            Alat bantu baca ramah lansia. Selalu ikuti arahan dokter dan apoteker Anda.
          </p>
        </div>
      </footer>
    </div>
  );
}
