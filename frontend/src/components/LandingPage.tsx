import React, { useRef, useState } from 'react';
import { 
  BookOpen, Upload, LogIn, FileText, MessageSquare, 
  Award, ChevronRight, Loader2, AlertCircle, Bookmark, ArrowRight
} from 'lucide-react';
import type { DocumentItem } from '../types';
import { uploadDocument } from '../lib/api';
import { ProfileDropdown } from './ProfileDropdown';

interface LandingPageProps {
  userEmail: string | null;
  memberId?: string;
  documents: DocumentItem[];
  onOpenAuth: (customMessage?: string) => void;
  onLogout: () => void;
  onUploadSuccess: (newDoc: DocumentItem) => void;
  onOpenWorkspace: (doc?: DocumentItem) => void;
  onFileSelectedPreAuth: (file: File) => void;
  isAutoUploading?: boolean;
  onOpenDashboard?: () => void;
  onOpenSettings?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  userEmail,
  memberId,
  documents,
  onOpenAuth,
  onLogout,
  onUploadSuccess,
  onOpenWorkspace,
  onFileSelectedPreAuth,
  isAutoUploading = false,
  onOpenDashboard,
  onOpenSettings,
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [previewHighlightedPage, setPreviewHighlightedPage] = useState<number>(14);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleBoxClick = () => {
    fileInputRef.current?.click();
  };

  const processFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setUploadError('Hanya format file .pdf yang didukung.');
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setUploadError('Ukuran file melebihi batas 20 MB.');
      return;
    }

    // Jika user belum login, simpan file sebagai pending upload dan arahkan ke login modal
    if (!userEmail) {
      setUploadError(null);
      onFileSelectedPreAuth(file);
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    try {
      const newDoc = await uploadDocument(file);
      onUploadSuccess(newDoc);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal mengunggah file PDF.';
      setUploadError(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans selection:bg-indigo-100 selection:text-indigo-900">
      {/* Navbar Minimalis */}
      <header className="h-16 border-b border-slate-200/80 bg-white/90 backdrop-blur-xs px-6 md:px-12 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shrink-0 shadow-2xs">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 text-sm tracking-tight">Konco-Sinauku</span>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                AI Study Buddy
              </span>
            </div>
          </div>
        </div>

        {/* Tombol Auth / Profile Dropdown */}
        <div className="flex items-center gap-3">
          {userEmail ? (
            <ProfileDropdown
              userEmail={userEmail}
              memberId={memberId || 'MBR-GUEST'}
              documentsCount={documents.length}
              onOpenDashboard={onOpenDashboard || (() => {})}
              onOpenSettings={onOpenSettings || (() => {})}
              onLogout={onLogout}
              onOpenWorkspace={() => onOpenWorkspace()}
              isWorkspace={false}
            />
          ) : (
            <button
              onClick={() => onOpenAuth()}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Masuk Akun</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-12 md:py-16 flex flex-col items-center">
        {/* Hero Copy */}
        <div className="text-center max-w-3xl flex flex-col items-center">
          <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.15]">
            Belajar Lebih Cerdas dengan Asisten AI Berbasis Dokumen Asli Anda
          </h1>

          <p className="mt-4 text-sm md:text-base text-slate-600 max-w-2xl leading-relaxed">
            Unggah modul PDF, diktat kuliah, atau buku pelajaran. Tanyakan materi secara langsung dengan sitasi halaman terverifikasi, intisari ringkasan, dan kuis evaluasi pemahaman.
          </p>
        </div>

        {/* INTERACTIVE SPLIT-SCREEN PREVIEW (Show, Do Not Describe) */}
        <div className="w-full mt-10 rounded-xl border border-slate-200 bg-slate-50/60 p-2 sm:p-3 shadow-xs">
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-200/80 bg-white rounded-t-lg text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-200"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-slate-200"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-slate-200"></span>
              <span className="ml-2 font-mono text-[11px] text-slate-600 font-medium">preview-workspace.konco-sinauku</span>
            </div>
            <span className="text-[11px] text-indigo-600 font-medium">Interaktif: Coba klik sitasi halaman</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 bg-white rounded-b-lg border border-t-0 border-slate-200/80 overflow-hidden min-h-[300px]">
            {/* Sisi Kiri: Mockup PDF Viewer */}
            <div className="p-4 border-b md:border-b-0 md:border-r border-slate-200 flex flex-col justify-between bg-slate-50/40">
              <div className="flex items-center justify-between text-xs border-b border-slate-200 pb-2.5 mb-3">
                <div className="flex items-center gap-1.5 font-medium text-slate-800">
                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                  <span>Modul_Fisika_Modern_Bab3.pdf</span>
                </div>
                <div className={`px-2 py-0.5 rounded text-[11px] font-mono tabular-nums font-medium ${
                  previewHighlightedPage === 14 
                    ? 'bg-indigo-100 text-indigo-700 ring-1 ring-indigo-400/50' 
                    : 'bg-slate-200/70 text-slate-700'
                }`}>
                  Hal {previewHighlightedPage} / 45
                </div>
              </div>

              {/* Teks Lembaran PDF Mockup */}
              <div className="flex-1 p-3 bg-white rounded border border-slate-200 text-xs text-slate-600 space-y-2 leading-relaxed">
                <p className="font-semibold text-slate-900 border-b border-slate-100 pb-1">
                  Bagian 3.2: Efek Fotolistrik & Dualisme Gelombang Partikel
                </p>
                <p className="text-[12px] text-slate-600">
                  Percobaan efek fotolistrik membuktikan bahwa cahaya memiliki sifat partikel yang disebut foton. Energi kinetik maksimum elektron yang lepas tidak bergantung pada intensitas cahaya, melainkan pada frekuensi gelombang cahaya yang menyinari permukaan logam tersebut.
                </p>
                <div className={`p-2 rounded border transition-colors ${
                  previewHighlightedPage === 14
                    ? 'bg-indigo-50/70 border-indigo-200 text-slate-800'
                    : 'bg-slate-50 border-slate-100 text-slate-500'
                }`}>
                  <span className="text-[10px] font-mono font-semibold text-indigo-600 block mb-0.5">
                    [Kutipan Halaman 14]:
                  </span>
                  <p className="text-[11px] italic">
                    "Persamaan Einstein: E_k = h.f - W_0, di mana W_0 adalah fungsi kerja logam."
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                <span>Viewer Presisi In-App</span>
                <span className="font-mono">Skala: 100%</span>
              </div>
            </div>

            {/* Sisi Kanan: Mockup AI Chat & Sitasi */}
            <div className="p-4 flex flex-col justify-between bg-white">
              <div className="space-y-3">
                {/* User Message */}
                <div className="flex items-start gap-2 justify-end">
                  <div className="bg-slate-900 text-white rounded-lg px-3 py-2 text-xs max-w-[85%]">
                    Mengapa energi kinetik fotoelektron tidak dipengaruhi intensitas cahaya?
                  </div>
                </div>

                {/* AI Assistant Message with Citation Button */}
                <div className="flex items-start gap-2">
                  <div className="w-6 h-6 rounded bg-indigo-600 text-white flex items-center justify-center shrink-0 text-[10px] font-bold">
                    AI
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 leading-relaxed max-w-[90%]">
                    <p>
                      Berdasarkan materi yang dipelajari, elektron menyerap satu foton sekaligus. Peningkatan intensitas hanya menambah jumlah foton, bukan energi masing-masing foton. Energi kinetik elektron hanya ditentukan oleh frekuensi cahaya dan fungsi kerja logam.
                    </p>
                    
                    {/* Tag Sitasi Interaktif */}
                    <div className="mt-2.5 pt-2 border-t border-slate-200 flex items-center gap-2">
                      <span className="text-[11px] text-slate-400">Rujukan Faktual:</span>
                      <button
                        onClick={() => setPreviewHighlightedPage(14)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-mono text-[11px] font-medium transition cursor-pointer"
                        title="Klik untuk melompatkan preview ke Halaman 14"
                      >
                        <Bookmark className="w-3 h-3 text-indigo-600" />
                        <span>[Halaman 14]</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                <span>Response Streaming SSE Aktif</span>
                <span className="text-indigo-600 font-medium">True RAG (Zero Halusinasi)</span>
              </div>
            </div>
          </div>
        </div>

        {/* DROPZONE INTAKE BENCH */}
        <div className="w-full max-w-xl mt-10">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".pdf"
            className="hidden"
          />

          <div
            onClick={handleBoxClick}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`rounded-xl border p-8 transition-colors cursor-pointer flex flex-col items-center justify-center text-center ${
              isDragging
                ? 'border-indigo-600 bg-indigo-50/50'
                : 'border-slate-300 hover:border-slate-400 bg-slate-50/50 hover:bg-slate-50/80'
            }`}
          >
            <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-indigo-600 mb-3 shadow-2xs">
              {isUploading || isAutoUploading ? (
                <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
              ) : (
                <Upload className="w-6 h-6 text-slate-700" />
              )}
            </div>

            <h3 className="font-bold text-slate-900 text-sm md:text-base">
              {isUploading || isAutoUploading
                ? 'Sedang Memproses & Mengindeks Dokumen...'
                : 'Unggah Berkas PDF Belajar'}
            </h3>

            <p className="mt-1 text-xs text-slate-500 max-w-sm">
              Seret dan lepaskan file PDF ke area ini, atau klik untuk memilih file dari komputer Anda.
            </p>

            <div className="mt-4 flex items-center gap-2 text-[11px] font-mono text-slate-500">
              <span className="px-2 py-0.5 rounded bg-white border border-slate-200">Maks. 20 MB</span>
              <span>•</span>
              <span className="px-2 py-0.5 rounded bg-white border border-slate-200">Maks. 50 Halaman</span>
              <span>•</span>
              <span className="px-2 py-0.5 rounded bg-white border border-slate-200">Format .PDF</span>
            </div>
          </div>

          {uploadError && (
            <div className="mt-3 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{uploadError}</span>
            </div>
          )}
        </div>

        {/* PERSONAL LIBRARY SHELF (Jika User Memiliki Dokumen) */}
        {documents.length > 0 && (
          <div className="w-full max-w-4xl mt-14 pt-10 border-t border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 tracking-tight">Perpustakaan Materi Anda</h2>
                <p className="text-xs text-slate-500">Pilih dokumen yang sudah pernah diunggah untuk melanjutkan sesi belajar.</p>
              </div>
              <button
                onClick={() => onOpenWorkspace()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                <span>Buka Ruang Belajar</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => onOpenWorkspace(doc)}
                  className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between group"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 shrink-0 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="overflow-hidden">
                      <h4 className="font-semibold text-xs text-slate-900 truncate group-hover:text-indigo-600 transition-colors">
                        {doc.filename}
                      </h4>
                      <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                        {doc.page_count} Halaman
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>Klik untuk belajar</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3 PILAR FITUR BELAJAR (Clean Minimalist Cards) */}
        <div className="w-full max-w-4xl mt-16 pt-10 border-t border-slate-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 bg-white">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
                <MessageSquare className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-slate-900 text-sm">Tanya Jawab & Sitasi Faktual</h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Asisten akademis formal menjawab pertanyaan Anda hanya berdasarkan isi dokumen dengan penanda rujukan [Halaman X].
              </p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-white">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
                <FileText className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-slate-900 text-sm">Ringkasan Eksekutif & Glosarium</h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Ekstraksi poin-poin krusial yang sering keluar pada ujian dan glosarium definisi istilah teknis dalam hitungan detik.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-white">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
                <Award className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-slate-900 text-sm">Kuis Pilihan Ganda Interaktif</h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Uji pemahaman per bab dengan format terstruktur, skor instan, dan ulasan mendalam pada setiap opsi jawaban.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Minimalis */}
      <footer className="border-t border-slate-200 py-6 px-6 text-center text-xs text-slate-400">
        <p>Konco-Sinauku • AI Study Buddy dengan True RAG & Dokumen Asli</p>
      </footer>
    </div>
  );
};
