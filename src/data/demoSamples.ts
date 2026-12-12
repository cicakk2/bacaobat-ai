import type { DemoSample } from "../types";

export const DEMO_SAMPLES: DemoSample[] = [
  {
    id: "paracetamol",
    title: "Sampel 1: Obat Demam & Nyeri (Paracetamol)",
    subtitle: "Kemasan tablet 500 mg dengan aturan minum harian",
    imageUrl: "/src/assets/images/demo_paracetamol_box_1797053840220.jpg",
  },
  {
    id: "batuk-sirup",
    title: "Sampel 2: Obat Batuk Sirup",
    subtitle: "Botol & kemasan sirup 60 ml dengan peringatan kantuk",
    imageUrl: "/src/assets/images/demo_cough_syrup_1797053842813.jpg",
  },
  {
    id: "resep-dokter",
    title: "Sampel 3: Resep Dokter Tulisan Tangan",
    subtitle: "Lembar resep klinik dengan tulisan tangan dokter",
    imageUrl: "/src/assets/images/demo_doctor_prescription_1797053844914.jpg",
  },
];

export async function fetchAssetAsBase64(
  url: string
): Promise<{ base64: string; mimeType: string; dataUrl: string }> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Gagal memuat gambar sampel bawaan.");
  }
  const blob = await response.blob();
  const mimeType = blob.type || "image/jpeg";

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Gagal membaca data gambar sampel."));
      }
    };
    reader.onerror = () => reject(new Error("Gagal mengonversi gambar sampel."));
    reader.readAsDataURL(blob);
  });

  const commaIdx = dataUrl.indexOf(",");
  const base64 = commaIdx !== -1 ? dataUrl.slice(commaIdx + 1) : dataUrl;

  return { base64, mimeType, dataUrl };
}
