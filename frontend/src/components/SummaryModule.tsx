import React, { useState, useEffect } from 'react';
import { Copy, Check, Sparkles, Loader2, CheckCircle2, RotateCw } from 'lucide-react';
import type { DocumentItem, SummaryData } from '../types';
import { fetchSummary, fetchExistingSummary } from '../lib/api';

interface SummaryModuleProps {
  document: DocumentItem | null;
}

export const SummaryModule: React.FC<SummaryModuleProps> = ({ document }) => {
  const [summaryData, setSummaryData] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Memuat ringkasan dari cache lokal, database backend, atau trigger generasi baru
  const loadSummary = async (forceRefresh: boolean = false) => {
    if (!document) return;

    // 1. Jika bukan forceRefresh, cek cache localStorage terlebih dahulu untuk respon instan
    if (!forceRefresh) {
      const cached = localStorage.getItem(`konco_summary_${document.id}`);
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (parsed && parsed.executive_summary) {
            setSummaryData(parsed);
            return;
          }
        } catch {
          // ignore parsing error
        }
      }
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      // 2. Jika bukan forceRefresh, periksa apakah backend sudah memiliki ringkasan tersimpan di database
      if (!forceRefresh) {
        const existing = await fetchExistingSummary(document.id);
        if (existing && existing.executive_summary) {
          setSummaryData(existing);
          localStorage.setItem(`konco_summary_${document.id}`, JSON.stringify(existing));
          setLoading(false);
          return;
        }
      }

      // 3. Jika belum ada atau user secara eksplisit meminta perbarui, panggil AI generator
      const data = await fetchSummary(document.id, undefined, forceRefresh);
      setSummaryData(data);
      localStorage.setItem(`konco_summary_${document.id}`, JSON.stringify(data));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat ringkasan.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (document) {
      // Cek cache lokal terlebih dahulu untuk menghindari jeda loading visual
      const cached = localStorage.getItem(`konco_summary_${document.id}`);
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (parsed && parsed.executive_summary) {
            setSummaryData(parsed);
            return;
          }
        } catch {
          // ignore
        }
      }

      setSummaryData(null);
      loadSummary(false);
    }
  }, [document?.id]);

  const handleCopy = () => {
    if (!summaryData) return;
    const text = `RINGKASAN EKSEKUTIF:\n${summaryData.executive_summary}\n\nPOIN-POIN KUNCI:\n${summaryData.key_points.map((p, i) => `${i + 1}. ${p}`).join('\n')}\n\nGLOSARIUM:\n${Object.entries(summaryData.glossary).map(([k, v]) => `• ${k}: ${v}`).join('\n')}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!document) {
    return (
      <div className="h-full flex items-center justify-center p-8 text-center text-slate-400 text-xs">
        Pilih materi terlebih dahulu untuk melihat ringkasan dokumen.
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-slate-50/50 overflow-y-auto p-4 space-y-4 font-sans">
      {/* Header Ringkasan */}
      <div className="bg-white rounded-xl p-3.5 border border-slate-200 flex items-center justify-between shrink-0 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>Intisari Materi Belajar</span>
            </h2>
            {summaryData && !loading && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-medium font-sans">
                <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                <span>Tersimpan</span>
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5 font-mono">
            Berdasarkan {document.page_count} halaman materi
          </p>
        </div>

        <div className="flex items-center gap-2">
          {summaryData && (
            <button
              onClick={handleCopy}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-medium transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'Tersalin' : 'Salin'}</span>
            </button>
          )}

          <button
            onClick={() => loadSummary(true)}
            disabled={loading}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors cursor-pointer disabled:opacity-50"
            title="Susun ulang ringkasan dengan analisis baru"
          >
            <RotateCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Menganalisis...' : 'Perbarui'}</span>
          </button>
        </div>
      </div>

      {loading && (
        <div className="py-16 text-center">
          <Loader2 className="w-6 h-6 text-indigo-600 animate-spin mx-auto mb-2" />
          <p className="text-xs text-slate-500 font-medium">Sedang menyusun ringkasan eksekutif & glosarium...</p>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          {errorMsg}
        </div>
      )}

      {summaryData && !loading && (
        <div className="space-y-4">
          {/* Ringkasan Eksekutif */}
          <section className="bg-white rounded-xl p-4 border border-slate-200 shadow-2xs">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider text-[11px] text-slate-400 mb-2">
              Ringkasan Eksekutif
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed text-pretty">
              {summaryData.executive_summary}
            </p>
          </section>

          {/* Poin-Poin Kunci */}
          <section className="bg-white rounded-xl p-4 border border-slate-200 shadow-2xs">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider text-[11px] text-slate-400 mb-2">
              Poin-Poin Inti ({summaryData.key_points.length} Butir)
            </h3>
            <ul className="space-y-2 mt-2">
              {summaryData.key_points.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed">
                  <span className="w-4 h-4 rounded-full bg-slate-100 text-slate-600 font-mono text-[10px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Glosarium Definisi Istilah */}
          {Object.keys(summaryData.glossary).length > 0 && (
            <section className="bg-white rounded-xl p-4 border border-slate-200 shadow-2xs">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider text-[11px] text-slate-400 mb-2">
                Glosarium Istilah Kunci
              </h3>
              <div className="divide-y divide-slate-100 mt-2">
                {Object.entries(summaryData.glossary).map(([term, definition], idx) => (
                  <div key={idx} className="py-2.5 first:pt-0 last:pb-0 grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <span className="font-semibold text-xs text-slate-900">{term}</span>
                    <span className="sm:col-span-2 text-xs text-slate-600 leading-relaxed">{definition}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
