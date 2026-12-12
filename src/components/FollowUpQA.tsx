import { useEffect, useRef, useState } from "react";
import {
  Loader2,
  MessageCircleQuestion,
  Mic,
  MicOff,
  Send,
  Volume2,
} from "lucide-react";
import type { AnalysisResult, FollowUpItem } from "../types";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const QUICK_QUESTIONS = [
  "Boleh diminum sebelum makan?",
  "Apakah obat ini bikin ngantuk?",
  "Bagaimana jika lupa minum?",
];

interface FollowUpQAProps {
  imageBase64: string;
  mimeType: string;
  analysis: AnalysisResult;
  items: FollowUpItem[];
  onAddItem: (item: FollowUpItem) => void;
  speech: {
    isSupported: boolean;
    speakingId: string | null;
    speak: (id: string, text: string) => void;
  };
}

export function FollowUpQA({
  imageBase64,
  mimeType,
  analysis,
  items,
  onAddItem,
  speech,
}: FollowUpQAProps) {
  const [question, setQuestion] = useState("");
  const [isAsking, setIsAsking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const SpeechRecognitionAPI: SpeechRecognitionCtor | undefined =
    typeof window !== "undefined"
      ? ((window as unknown as Record<string, SpeechRecognitionCtor>).SpeechRecognition ||
        (window as unknown as Record<string, SpeechRecognitionCtor>).webkitSpeechRecognition)
      : undefined;

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const submitQuestion = async (qText: string) => {
    const trimmed = qText.trim();
    if (!trimmed || isAsking) return;

    setErrorMsg(null);
    setIsAsking(true);

    try {
      const response = await fetch("/api/ask-followup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64,
          mimeType,
          question: trimmed,
          previousAnalysis: analysis,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.error ||
            "Maaf, pertanyaan belum bisa dijawab saat ini. Silakan coba lagi."
        );
      }

      onAddItem({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        question: trimmed,
        answer: data.jawaban,
        createdAt: Date.now(),
      });
      setQuestion("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Terjadi gangguan jaringan saat mengirim pertanyaan."
      );
    } finally {
      setIsAsking(false);
    }
  };

  const toggleVoiceInput = () => {
    if (!SpeechRecognitionAPI) {
      setErrorMsg(
        "Maaf, browser ini belum mendukung input suara. Silakan ketik pertanyaan Anda atau pilih tombol cepat di atas."
      );
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    setErrorMsg(null);
    const recognition = new SpeechRecognitionAPI();
    recognition.lang = "id-ID";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setQuestion(transcript);
      }
    };

    recognition.onerror = () => {
      setIsListening(false);
      setErrorMsg(
        "Suara tidak terdengar jelas. Silakan coba tekan mikrofon lagi atau ketik pertanyaan Anda."
      );
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  return (
    <section
      aria-labelledby="qa-heading"
      className="w-full min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-7 hc:border-yellow-400 hc:bg-zinc-950"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F4C81] text-white hc:bg-yellow-400 hc:text-black"
        >
          <MessageCircleQuestion className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <h3
            id="qa-heading"
            className="font-display [overflow-wrap:anywhere] text-xl font-bold text-slate-900 sm:text-2xl hc:text-yellow-400"
          >
            Tanya Seputar Obat Ini
          </h3>
          <p className="mt-0.5 [overflow-wrap:anywhere] text-base text-slate-600 hc:text-white">
            Pilih pertanyaan cepat di bawah atau tanyakan hal lain dengan teks maupun suara.
          </p>
        </div>
      </div>

      {/* 3 Quick Question Buttons */}
      <div className="mt-5 flex w-full min-w-0 flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:gap-3">
        {QUICK_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={isAsking}
            onClick={() => submitQuestion(q)}
            className="min-h-[48px] w-full [overflow-wrap:anywhere] rounded-xl border border-[#0F4C81]/30 bg-[#F8FAFC] px-4 py-2.5 text-left text-base font-semibold text-[#0F4C81] transition-colors hover:bg-[#0F4C81] hover:text-white disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto hc:border-yellow-400 hc:bg-black hc:text-yellow-400 hc:hover:bg-yellow-400 hc:hover:text-black"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Text & Voice Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitQuestion(question);
        }}
        className="mt-5 flex w-full min-w-0 flex-col gap-3 sm:flex-row"
      >
        <div className="relative min-w-0 flex-1">
          <label htmlFor="followup-input" className="sr-only">
            Tulis pertanyaan seputar obat ini
          </label>
          <input
            id="followup-input"
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={isAsking}
            placeholder="Contoh: Boleh diminum bersama teh manis?"
            className="min-h-[54px] w-full min-w-0 rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 sm:text-lg hc:border-white hc:bg-black hc:text-white hc:placeholder:text-zinc-400"
          />
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:gap-3">
          {SpeechRecognitionAPI && (
            <button
              type="button"
              onClick={toggleVoiceInput}
              disabled={isAsking}
              aria-pressed={isListening}
              aria-label={
                isListening ? "Hentikan rekam suara" : "Tanya dengan suara"
              }
              className={`flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-base font-bold transition-colors sm:w-auto sm:whitespace-nowrap ${
                isListening
                  ? "border-red-700 bg-red-700 text-white hc:border-yellow-400 hc:bg-yellow-400 hc:text-black"
                  : "border-slate-300 bg-[#F8FAFC] text-slate-900 hover:bg-slate-100 hc:border-white hc:bg-black hc:text-white hc:hover:bg-zinc-900"
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>Berhenti</span>
                </>
              ) : (
                <>
                  <Mic className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>Bicara</span>
                </>
              )}
            </button>
          )}

          <button
            type="submit"
            disabled={isAsking || !question.trim()}
            className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F4C81] px-6 py-3 text-base font-bold text-white transition-colors hover:bg-[#0c3c66] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:text-lg sm:whitespace-nowrap hc:bg-yellow-400 hc:text-black hc:hover:bg-yellow-300"
          >
            {isAsking ? (
              <>
                <Loader2 className="h-5 w-5 shrink-0 animate-spin" aria-hidden="true" />
                <span>Menjawab...</span>
              </>
            ) : (
              <>
                <Send className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Tanyakan</span>
              </>
            )}
          </button>
        </div>
      </form>

      {isListening && (
        <p className="mt-3 text-base font-semibold text-[#0F4C81] hc:text-yellow-400">
          Mendengarkan suara Anda... Silakan ucapkan pertanyaan dengan jelas.
        </p>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 [overflow-wrap:anywhere] rounded-xl border border-red-300 bg-red-50 p-4 text-base font-medium text-red-900 hc:border-yellow-400 hc:bg-black hc:text-yellow-400"
        >
          {errorMsg}
        </div>
      )}

      {/* Answers List */}
      {items.length > 0 && (
        <div className="mt-6 space-y-4">
          {items.map((item) => {
            const audioId = `qa-${item.id}`;
            const isPlaying = speech.speakingId === audioId;
            return (
              <div
                key={item.id}
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:p-5 hc:border-white hc:bg-black"
              >
                <p className="[overflow-wrap:anywhere] text-base font-bold text-[#0F4C81] hc:text-yellow-400">
                  Pertanyaan: {item.question}
                </p>
                <p className="mt-2 [overflow-wrap:anywhere] text-base leading-relaxed text-slate-900 sm:text-lg hc:text-white">
                  {item.answer}
                </p>
                {speech.isSupported && (
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => speech.speak(audioId, item.answer)}
                      className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold transition-colors sm:w-auto ${
                        isPlaying
                          ? "border-[#15803D] bg-[#15803D] text-white hc:border-yellow-400 hc:bg-yellow-400 hc:text-black"
                          : "border-slate-300 bg-white text-slate-900 hover:bg-slate-100 hc:border-yellow-400 hc:bg-zinc-950 hc:text-yellow-400 hc:hover:bg-zinc-900"
                      }`}
                    >
                      <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        {isPlaying ? "Hentikan Suara" : "Dengarkan Jawaban"}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
