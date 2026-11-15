import React from 'react';
import { 
  X, Settings, Cpu, HardDrive, ShieldCheck, 
  Trash2, CheckCircle2 
} from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string | null;
  memberId: string;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  userEmail,
  memberId,
}) => {
  const [clearedNotice, setClearedNotice] = React.useState(false);

  if (!isOpen) return null;

  const handleClearCache = () => {
    if (window.confirm('Bersihkan cache preferensi lokal? (Sesi login Anda tidak akan terhapus)')) {
      const savedEmail = localStorage.getItem('konco_user_email');
      const savedMember = localStorage.getItem('konco_member_id');
      localStorage.clear();
      if (savedEmail) localStorage.setItem('konco_user_email', savedEmail);
      if (savedMember) localStorage.setItem('konco_member_id', savedMember);
      setClearedNotice(true);
      setTimeout(() => setClearedNotice(false), 3000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-md w-full shadow-xl border border-slate-200 overflow-hidden max-h-[85vh] flex flex-col font-sans">
        {/* Header Modal */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-slate-800 text-white flex items-center justify-center">
              <Settings className="w-3.5 h-3.5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Pengaturan Sistem & AI</h2>
              <p className="text-[11px] text-slate-500">Konfigurasi arsitektur & parameter akun</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Konten Pengaturan */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs text-slate-700">
          {clearedNotice && (
            <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Cache preferensi lokal berhasil dibersihkan.</span>
            </div>
          )}

          {/* Bagian 1: Akun & Keanggotaan */}
          <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-2">
            <h4 className="font-semibold text-slate-900 text-[11px] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
              <span>Informasi Keanggotaan</span>
            </h4>
            <div className="flex items-center justify-between py-1 border-b border-slate-200/60 text-[11px]">
              <span className="text-slate-500">Email Akun:</span>
              <span className="font-medium text-slate-900">{userEmail || 'Tamu'}</span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-slate-200/60 text-[11px]">
              <span className="text-slate-500">Member ID:</span>
              <span className="font-mono font-medium text-indigo-700">{memberId}</span>
            </div>
            <div className="flex items-center justify-between py-1 text-[11px]">
              <span className="text-slate-500">Isolasi Data:</span>
              <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-mono text-[10px] font-medium">
                Aktif (Strict per-member)
              </span>
            </div>
          </div>

          {/* Bagian 2: Mesin AI */}
          <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-2">
            <h4 className="font-semibold text-slate-900 text-[11px] flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-indigo-600" />
              <span>Mesin AI & LLM Engine</span>
            </h4>
            <div className="flex items-center justify-between py-1 border-b border-slate-200/60 text-[11px]">
              <span className="text-slate-500">Model Generasi:</span>
              <span className="font-mono text-slate-900">OpenRouter (Free) / Gemini 3.8</span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-slate-200/60 text-[11px]">
              <span className="text-slate-500">Model Embedding:</span>
              <span className="font-mono text-slate-900">text-embedding-004 (768 Dimensi)</span>
            </div>
            <div className="flex items-center justify-between py-1 text-[11px]">
              <span className="text-slate-500">Streaming Response:</span>
              <span className="font-mono text-slate-900">Server-Sent Events (SSE)</span>
            </div>
          </div>

          {/* Bagian 3: Batasan Dokumen */}
          <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-2">
            <h4 className="font-semibold text-slate-900 text-[11px] flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-slate-500" />
              <span>Spesifikasi Berkas</span>
            </h4>
            <div className="flex items-center justify-between py-1 border-b border-slate-200/60 text-[11px]">
              <span className="text-slate-500">Format:</span>
              <span className="font-mono text-slate-900">Portable Document Format (.pdf)</span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-slate-200/60 text-[11px]">
              <span className="text-slate-500">Maks. Ukuran:</span>
              <span className="font-mono text-slate-900">20 MB</span>
            </div>
            <div className="flex items-center justify-between py-1 text-[11px]">
              <span className="text-slate-500">Maks. Halaman:</span>
              <span className="font-mono text-slate-900">50 Halaman per berkas</span>
            </div>
          </div>

          {/* Pembersihan Cache */}
          <div className="pt-2 flex items-center justify-between">
            <div>
              <p className="font-medium text-slate-800 text-xs">Bersihkan Cache Lokal</p>
              <p className="text-[11px] text-slate-400">Hapus cache preferensi tampilan browser</p>
            </div>
            <button
              onClick={handleClearCache}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-rose-300 hover:bg-rose-50 text-slate-600 hover:text-rose-600 font-medium transition-colors cursor-pointer text-xs"
            >
              <Trash2 className="w-3 h-3" />
              <span>Bersihkan</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
