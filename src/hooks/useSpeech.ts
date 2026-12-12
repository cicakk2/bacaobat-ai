import { useCallback, useEffect, useRef, useState } from "react";

export function useSpeech() {
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const isSupported =
    typeof window !== "undefined" && "speechSynthesis" in window;
  const currentIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isSupported) return;

    const updateVoices = () => {
      const available = window.speechSynthesis.getVoices();
      if (available.length > 0) {
        setVoices(available);
      }
    };

    updateVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", updateVoices);

    return () => {
      window.speechSynthesis.removeEventListener?.("voiceschanged", updateVoices);
      window.speechSynthesis.cancel();
    };
  }, [isSupported]);

  const stop = useCallback(() => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    currentIdRef.current = null;
    setSpeakingId(null);
  }, [isSupported]);

  const speak = useCallback(
    (id: string, text: string) => {
      if (!isSupported || !text.trim()) return;

      // Toggle off if pressing the already-playing section
      if (currentIdRef.current === id && window.speechSynthesis.speaking) {
        stop();
        return;
      }

      window.speechSynthesis.cancel();
      currentIdRef.current = id;
      setSpeakingId(id);

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "id-ID";
      utterance.rate = 0.85;
      utterance.pitch = 1.0;

      const indonesianVoice =
        voices.find((v) => v.lang.toLowerCase() === "id-id") ||
        voices.find((v) => v.lang.toLowerCase().startsWith("id"));
      if (indonesianVoice) {
        utterance.voice = indonesianVoice;
      }

      utterance.onend = () => {
        if (currentIdRef.current === id) {
          currentIdRef.current = null;
          setSpeakingId(null);
        }
      };

      utterance.onerror = () => {
        if (currentIdRef.current === id) {
          currentIdRef.current = null;
          setSpeakingId(null);
        }
      };

      window.speechSynthesis.speak(utterance);
    },
    [isSupported, stop, voices]
  );

  return {
    isSupported,
    speakingId,
    isSpeaking: speakingId !== null,
    speak,
    stop,
  };
}
