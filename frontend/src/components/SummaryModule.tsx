import React, { useState, useEffect } from 'react';
import { Copy, Check, Sparkles, Loader2 } from 'lucide-react';
import type { DocumentItem, SummaryData } from '../types';
import { fetchSummary } from '../lib/api';

interface SummaryModuleProps {
  document: DocumentItem | null;
}

export const SummaryModule: React.FC<SummaryModuleProps> = ({ document }) => {
  const [summaryData, setSummaryData] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadSummary = async () => {
    if (!document) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchSummary(document.id);
      setSummaryData(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat ringkasan.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (document) {
      setSummaryData(null);
      loadSummary();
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
    <div className="h-full flex flex-col bg-slate-50/50 overflow-y-auto p-4 space-y-4">
      {/* Header Ringkasan */}
      <div className="bg-white rounded-xl p-3.5 border border-slate-200 flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>Intisari Materi Belajar</span>
          </h2>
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
            onClick={loadSummary}
            disabled={loading}
            className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Menganalisis...' : 'Perbarui'}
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
          <section className="bg-white rounded-xl p-4 border border-slate-200">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider text-[11px] text-slate-400 mb-2">
              Ringkasan Eksekutif
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed text-pretty">
              {summaryData.executive_summary}
            </p>
          </section>

          {/* Poin-Poin Kunci */}
          <section className="bg-white rounded-xl p-4 border border-slate-200">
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
            <section className="bg-white rounded-xl p-4 border border-slate-200">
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
