import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, ZoomIn, ZoomOut, FileText } from 'lucide-react';
import type { DocumentItem } from '../types';
import { getDocumentPdfUrl } from '../lib/api';

interface PDFViewerPanelProps {
  document: DocumentItem | null;
  currentPage: number;
  onPageChange: (newPage: number) => void;
}

export const PDFViewerPanel: React.FC<PDFViewerPanelProps> = ({
  document,
  currentPage,
  onPageChange,
}) => {
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [isPulsing, setIsPulsing] = useState<boolean>(false);

  // Trigger subtle pulse highlight when page changes (e.g. from citation click)
  useEffect(() => {
    setIsPulsing(true);
    const timer = setTimeout(() => setIsPulsing(false), 1200);
    return () => clearTimeout(timer);
  }, [currentPage]);

  if (!document) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-slate-50/50">
        <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 mb-3 shadow-2xs">
          <FileText className="w-6 h-6" />
        </div>
        <h3 className="font-semibold text-slate-800 text-sm">Dokumen Belum Dipilih</h3>
        <p className="text-xs text-slate-500 max-w-xs mt-1 leading-relaxed">
          Pilih salah satu materi di perpustakaan atau unggah file modul baru untuk ditampilkan di panel ini.
        </p>
      </div>
    );
  }

  const pdfUrl = getDocumentPdfUrl(document.id);
  const totalPages = document.page_count;

  const handlePrevPage = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1);
    }
  };

  const handlePageInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value);
    if (!isNaN(val) && val >= 1 && val <= totalPages) {
      onPageChange(val);
    }
  };

  return (
    <div className="h-full flex flex-col bg-slate-50 overflow-hidden">
      {/* Precision PDF Toolbar */}
      <div className="h-11 bg-white border-b border-slate-200 px-3 flex items-center justify-between text-xs shrink-0">
        <div className="flex items-center gap-2 overflow-hidden mr-2">
          <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="font-medium text-slate-800 truncate text-xs" title={document.filename}>
            {document.filename}
          </span>
        </div>

        {/* Navigasi Halaman dengan Efek Pulse */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={handlePrevPage}
            disabled={currentPage <= 1}
            className="p-1 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
            title="Halaman Sebelumnya"
            aria-label="Halaman Sebelumnya"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded border border-slate-200 bg-slate-50/80 transition-all ${
            isPulsing ? 'pulse-highlight' : ''
          }`}>
            <input
              type="number"
              min={1}
              max={totalPages}
              value={currentPage}
              onChange={handlePageInput}
              className="w-9 text-center bg-transparent text-xs font-mono tabular-nums font-semibold text-slate-900 focus:outline-hidden"
              aria-label="Halaman saat ini"
            />
            <span className="text-slate-400 font-mono text-[11px]">/ {totalPages}</span>
          </div>

          <button
            onClick={handleNextPage}
            disabled={currentPage >= totalPages}
            className="p-1 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
            title="Halaman Berikutnya"
            aria-label="Halaman Berikutnya"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Zoom & External Link */}
        <div className="flex items-center gap-1 shrink-0 ml-2">
          <button
            onClick={() => setZoomLevel((z) => Math.max(50, z - 15))}
            className="p-1 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            title="Perkecil"
            aria-label="Perkecil"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] font-mono tabular-nums text-slate-500 w-8 text-center">
            {zoomLevel}%
          </span>
          <button
            onClick={() => setZoomLevel((z) => Math.min(200, z + 15))}
            className="p-1 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            title="Perbesar"
            aria-label="Perbesar"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <a
            href={pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1 ml-0.5 rounded text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            title="Buka PDF di Tab Baru"
            aria-label="Buka PDF di Tab Baru"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Frame PDF Asli */}
      <div className="flex-1 w-full h-full bg-slate-200/50 overflow-hidden relative">
        <iframe
          key={`${document.id}-page-${currentPage}-${zoomLevel}`}
          src={`${pdfUrl}#page=${currentPage}&zoom=${zoomLevel}`}
          className="w-full h-full border-none"
          title="Pratinjau PDF Asli"
        />
      </div>
    </div>
  );
};
