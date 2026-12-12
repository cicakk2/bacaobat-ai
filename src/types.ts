export interface AnalysisResult {
  status: "SUKSES" | "BUTUH_FOTO_ULANG";
  pesan_status: string;
  nama_obat: string;
  kegunaan_utama: string;
  aturan_pakai_besar: string;
  detail_cara_minum: string[];
  peringatan_dan_pantangan: string[];
  efek_samping_umum: string[];
  cara_penyimpanan: string;
  naskah_suara: string;
  disclaimer_medis: string;
}

export interface FollowUpItem {
  id: string;
  question: string;
  answer: string;
  createdAt: number;
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  thumbnailUrl: string;
  sourceLabel: string;
  analysis: AnalysisResult;
}

export interface DemoSample {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
}

export interface AccessibilityPrefs {
  largeText: boolean;
  highContrast: boolean;
}
