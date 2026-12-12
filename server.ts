import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_GEMINI_MODEL = "gemini-4-hydrogen";
const FALLBACK_GEMINI_MODEL = "gemini-3.5-flash-lite";

const SYSTEM_INSTRUCTION =
  "Anda adalah BacaObat AI, asisten aksesibilitas kesehatan yang ramah, teliti, dan berempati untuk membantu lansia dan masyarakat umum memahami obat serta dokumen medis. Gunakan Bahasa Indonesia sehari-hari yang sopan, sederhana, dan bebas istilah medis yang rumit. Jika gambar buram, gelap, atau bukan produk kesehatan/obat, set status menjadi 'BUTUH_FOTO_ULANG' dan minta pengguna memfoto ulang dengan ramah. Selalu sertakan pengingat keamanan bahwa informasi ini bukan pengganti saran dokter atau apoteker.";

const FOLLOWUP_SYSTEM_INSTRUCTION =
  "Anda adalah BacaObat AI, asisten aksesibilitas kesehatan yang ramah, teliti, dan berempati untuk membantu lansia. Jawablah pertanyaan tentang obat atau resep pada gambar menggunakan Bahasa Indonesia sehari-hari yang sopan dan mudah dimengerti. Berikan jawaban singkat dan langsung pada intinya (maksimal 3 kalimat sederhana). Jika pertanyaan menyangkut perubahan dosis atau kondisi serius, ingatkan dengan lembut untuk berkonsultasi dengan dokter atau apoteker.";

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function cleanBase64(dataUrlOrBase64: string): string {
  const commaIdx = dataUrlOrBase64.indexOf(",");
  if (dataUrlOrBase64.startsWith("data:") && commaIdx !== -1) {
    return dataUrlOrBase64.slice(commaIdx + 1);
  }
  return dataUrlOrBase64.trim();
}

function formatFriendlyError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();

  if (lower.includes("403") || lower.includes("permission_denied") || lower.includes("api_key_invalid") || lower.includes("api key")) {
    return {
      status: 403,
      message:
        "Kunci akses layanan AI belum valid atau tidak memiliki izin. Silakan periksa pengaturan API Key di panel Secrets.",
    };
  }
  if (lower.includes("429") || lower.includes("resource_exhausted") || lower.includes("quota")) {
    return {
      status: 429,
      message:
        "Layanan sedang sibuk karena batas pemakaian tercapai. Mohon tunggu beberapa saat lalu coba lagi.",
    };
  }
  if (lower.includes("404") || lower.includes("not_found")) {
    return {
      status: 502,
      message: "Model AI tidak ditemukan saat ini. Silakan coba beberapa saat lagi.",
    };
  }
  return {
    status: 500,
    message:
      "Maaf, terjadi kendala saat membaca gambar obat Anda. Pastikan koneksi internet lancar lalu silakan coba lagi.",
  };
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : "";
      const isTransient = msg.includes("503") || msg.includes("timeout") || msg.includes("econnreset") || msg.includes("unavailable");
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 700 * attempt));
    }
  }
  throw lastErr;
}

const analysisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    status: {
      type: Type.STRING,
      description: "Harus bernilai tepat 'SUKSES' jika foto obat/resep terbaca jelas, atau 'BUTUH_FOTO_ULANG' jika buram, gelap, terpotong, atau bukan produk kesehatan/resep.",
    },
    pesan_status: {
      type: Type.STRING,
      description: "Penjelasan singkat status pembacaan atau panduan ramah cara memfoto ulang jika buram/bukan obat.",
    },
    nama_obat: {
      type: Type.STRING,
      description: "Nama merek dan kandungan utama obat dalam bahasa sederhana (atau 'Tidak terbaca' jika BUTUH_FOTO_ULANG).",
    },
    kegunaan_utama: {
      type: Type.STRING,
      description: "Penjelasan singkat 1-2 kalimat tentang fungsi atau manfaat utama obat dalam bahasa sehari-hari.",
    },
    aturan_pakai_besar: {
      type: Type.STRING,
      description: "Ringkasan aturan minum obat yang sangat jelas dan singkat, contoh: '3 Kali Sehari • 1 Tablet • Sesudah Makan'.",
    },
    detail_cara_minum: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Daftar langkah-langkah cara minum atau memakai obat yang jelas bagi lansia.",
    },
    peringatan_dan_pantangan: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Daftar peringatan keamanan dan pantangan penting yang harus diperhatikan.",
    },
    efek_samping_umum: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Daftar efek samping ringan yang wajar terjadi.",
    },
    cara_penyimpanan: {
      type: Type.STRING,
      description: "Cara menyimpan obat dengan benar di rumah.",
    },
    naskah_suara: {
      type: Type.STRING,
      description: "Narasi hangat, lengkap, sopan, dan natural dalam Bahasa Indonesia untuk dibacakan oleh fitur suara kepada lansia.",
    },
    disclaimer_medis: {
      type: Type.STRING,
      description: "Pengingat keamanan ramah bahwa informasi ini alat bantu baca dan bukan pengganti saran dokter atau apoteker.",
    },
  },
  required: [
    "status",
    "pesan_status",
    "nama_obat",
    "kegunaan_utama",
    "aturan_pakai_besar",
    "detail_cara_minum",
    "peringatan_dan_pantangan",
    "efek_samping_umum",
    "cara_penyimpanan",
    "naskah_suara",
    "disclaimer_medis",
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/analyze-medicine", async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(500).json({
          error:
            "Layanan AI belum siap karena kunci API server belum diatur. Silakan periksa panel Secrets.",
        });
        return;
      }

      const { imageBase64, mimeType } = req.body ?? {};
      if (typeof imageBase64 !== "string" || !imageBase64.trim()) {
        res.status(400).json({
          error: "Gambar belum diterima. Silakan pilih atau ambil foto kemasan obat terlebih dahulu.",
        });
        return;
      }

      const normalizedMime =
        typeof mimeType === "string" && ALLOWED_MIME_TYPES.has(mimeType.toLowerCase())
          ? mimeType.toLowerCase() === "image/jpg"
            ? "image/jpeg"
            : mimeType.toLowerCase()
          : "image/jpeg";

      const base64Data = cleanBase64(imageBase64);

      const runGenerate = (model: string) =>
        withRetry(() =>
          ai.models.generateContent({
            model,
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType: normalizedMime,
                    data: base64Data,
                  },
                },
                {
                  text: "Tolong baca dan jelaskan gambar kemasan obat, botol sirup, atau resep dokter ini dalam Bahasa Indonesia yang sangat ramah dan mudah dipahami lansia. Isi seluruh bidang JSON sesuai skema yang ditentukan. Jika ini resep dokter dengan lebih dari satu obat, rangkum seluruh obat yang tertulis di resep secara jelas pada bagian aturan pakai dan detail cara minum.",
                },
              ],
            },
            config: {
              systemInstruction: SYSTEM_INSTRUCTION,
              responseMimeType: "application/json",
              responseSchema: analysisResponseSchema,
            },
          })
        );

      let response;
      try {
        response = await runGenerate(PRIMARY_GEMINI_MODEL);
      } catch (err) {
        const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
        if (msg.includes("404") || msg.includes("not_found")) {
          response = await runGenerate(FALLBACK_GEMINI_MODEL);
        } else {
          throw err;
        }
      }

      const text = response.text?.trim();
      if (!text) {
        res.status(502).json({
          error: "AI tidak mengembalikan hasil pembacaan. Silakan coba foto ulang dengan cahaya lebih terang.",
        });
        return;
      }

      const parsed = JSON.parse(text);
      res.json(parsed);
    } catch (err) {
      console.error("Error /api/analyze-medicine:", err);
      const formatted = formatFriendlyError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post("/api/ask-followup", async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(500).json({
          error:
            "Layanan AI belum siap karena kunci API server belum diatur. Silakan periksa panel Secrets.",
        });
        return;
      }

      const { imageBase64, mimeType, question, previousAnalysis } = req.body ?? {};
      if (typeof question !== "string" || !question.trim()) {
        res.status(400).json({ error: "Silakan tuliskan atau ucapkan pertanyaan Anda terlebih dahulu." });
        return;
      }

      const parts: Array<
        | { inlineData: { mimeType: string; data: string } }
        | { text: string }
      > = [];

      if (typeof imageBase64 === "string" && imageBase64.trim()) {
        const normalizedMime =
          typeof mimeType === "string" && ALLOWED_MIME_TYPES.has(mimeType.toLowerCase())
            ? mimeType.toLowerCase() === "image/jpg"
              ? "image/jpeg"
              : mimeType.toLowerCase()
            : "image/jpeg";
        parts.push({
          inlineData: {
            mimeType: normalizedMime,
            data: cleanBase64(imageBase64),
          },
        });
      }

      const contextSummary = previousAnalysis
        ? `Ringkasan obat yang sudah dibaca sebelumnya:\nNama Obat: ${previousAnalysis.nama_obat || "-"}\nKegunaan: ${previousAnalysis.kegunaan_utama || "-"}\nAturan Pakai: ${previousAnalysis.aturan_pakai_besar || "-"}\nPeringatan: ${(previousAnalysis.peringatan_dan_pantangan || []).join("; ")}`
        : "";

      parts.push({
        text: `${contextSummary}\n\nPertanyaan pengguna: "${question.trim()}"\n\nBerikan jawaban yang sopan, hangat, dan sangat mudah dipahami lansia dalam maksimal 3 kalimat sederhana.`,
      });

      const runFollowUp = (model: string, useLowThinking: boolean) =>
        withRetry(() =>
          ai.models.generateContent({
            model,
            contents: { parts },
            config: {
              systemInstruction: FOLLOWUP_SYSTEM_INSTRUCTION,
              responseMimeType: "application/json",
              ...(useLowThinking ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  jawaban: {
                    type: Type.STRING,
                    description: "Jawaban singkat maksimal 3 kalimat sederhana dalam Bahasa Indonesia ramah lansia.",
                  },
                },
                required: ["jawaban"],
              },
            },
          })
        );

      let response;
      try {
        response = await runFollowUp(PRIMARY_GEMINI_MODEL, true);
      } catch (err) {
        const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
        if (msg.includes("404") || msg.includes("not_found")) {
          response = await runFollowUp(FALLBACK_GEMINI_MODEL, false);
        } else {
          throw err;
        }
      }

      const text = response.text?.trim();
      if (!text) {
        res.status(502).json({
          error: "Maaf, jawaban tidak dapat dibuat saat ini. Silakan coba tanyakan lagi.",
        });
        return;
      }

      const parsed = JSON.parse(text);
      res.json({ jawaban: parsed.jawaban });
    } catch (err) {
      console.error("Error /api/ask-followup:", err);
      const formatted = formatFriendlyError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build files not found. Run npm run build first.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`BacaObat AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
