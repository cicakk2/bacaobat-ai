import type { AccessibilityPrefs, HistoryItem } from "../types";

const PREFS_KEY = "bacaobat_a11y_prefs_v1";
const HISTORY_KEY = "bacaobat_scan_history_v1";
const MAX_HISTORY_ITEMS = 15;

export function loadPrefs(): AccessibilityPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { largeText: false, highContrast: false };
    const parsed = JSON.parse(raw);
    return {
      largeText: Boolean(parsed.largeText),
      highContrast: Boolean(parsed.highContrast),
    };
  } catch {
    return { largeText: false, highContrast: false };
  }
}

export function savePrefs(prefs: AccessibilityPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors for preferences
  }
}

export function loadHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function saveHistoryList(items: HistoryItem[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, MAX_HISTORY_ITEMS)));
  } catch {
    // If quota exceeded, trim oldest entries and retry once
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 5)));
    } catch {
      // Ignore unrecoverable storage failure
    }
  }
}

export async function createThumbnailDataUrl(
  sourceDataUrl: string,
  maxWidth = 640,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const ratio = img.width > maxWidth ? maxWidth / img.width : 1;
      const width = Math.round(img.width * ratio);
      const height = Math.round(img.height * ratio);

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(sourceDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      try {
        resolve(canvas.toDataURL("image/jpeg", quality));
      } catch {
        resolve(sourceDataUrl);
      }
    };
    img.onerror = () => resolve(sourceDataUrl);
    img.src = sourceDataUrl;
  });
}

export async function fileToBase64(
  file: File
): Promise<{ base64: string; mimeType: string; dataUrl: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Gagal membaca berkas gambar."));
      }
    };
    reader.onerror = () => reject(new Error("Berkas gambar tidak dapat dibuka."));
    reader.readAsDataURL(file);
  });

  const commaIdx = dataUrl.indexOf(",");
  const base64 = commaIdx !== -1 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const mimeType = file.type || "image/jpeg";

  return { base64, mimeType, dataUrl };
}
