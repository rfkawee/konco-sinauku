import React, { useRef, useState } from 'react';
import { Upload, FileText, Trash2, AlertCircle, Loader2 } from 'lucide-react';
import type { DocumentItem } from '../types';
import { uploadDocument, deleteDocument } from '../lib/api';

interface DocumentSidebarProps {
  documents: DocumentItem[];
  activeDoc: DocumentItem | null;
  onSelectDoc: (doc: DocumentItem) => void;
  onRefreshDocs: () => void;
}

export const DocumentSidebar: React.FC<DocumentSidebarProps> = ({
  documents,
  activeDoc,
  onSelectDoc,
  onRefreshDocs,
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setUploadError('Hanya file PDF yang diperbolehkan.');
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setUploadError('Ukuran file melebihi batas 20 MB.');
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    try {
      const newDoc = await uploadDocument(file);
      onRefreshDocs();
      onSelectDoc(newDoc);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal mengunggah dokumen.';
      setUploadError(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (docId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Apakah Anda yakin ingin menghapus materi ini?')) return;
    try {
      await deleteDocument(docId);
      onRefreshDocs();
    } catch (err) {
      alert('Gagal menghapus dokumen.');
    }
  };

  return (
    <aside className="w-72 border-r border-slate-200 bg-white flex flex-col h-[calc(100vh-3.5rem)] shrink-0">
      <div className="p-3.5 border-b border-slate-200/80">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-900">Perpustakaan Materi</h2>
          <span className="text-[11px] font-mono tabular-nums bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-medium">
            {documents.length} Dokumen
          </span>
        </div>

        {/* Tombol Upload */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".pdf"
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="mt-3 w-full py-2 px-3 rounded-lg border border-slate-200 hover:border-slate-300 bg-slate-50 hover:bg-slate-100/80 text-slate-700 font-medium text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
        >
          {isUploading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
              <span>Mengindeks PDF...</span>
            </>
          ) : (
            <>
              <Upload className="w-3.5 h-3.5 text-slate-500" />
              <span>Unggah PDF Baru</span>
            </>
          )}
        </button>

        {uploadError && (
          <div className="mt-2.5 p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-600" />
            <span>{uploadError}</span>
          </div>
        )}
      </div>

      {/* Daftar Dokumen */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
        {documents.length === 0 ? (
          <div className="text-center py-12 px-3">
            <FileText className="w-6 h-6 text-slate-300 mx-auto mb-2" />
            <p className="text-xs text-slate-600 font-medium">Belum ada materi</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Unggah file modul PDF untuk memulai belajar.
            </p>
          </div>
        ) : (
          documents.map((doc) => {
            const isActive = activeDoc?.id === doc.id;
            return (
              <div
                key={doc.id}
                onClick={() => onSelectDoc(doc)}
                className={`p-2.5 rounded-lg border transition-colors cursor-pointer flex items-center justify-between group ${
                  isActive
                    ? 'bg-indigo-50/70 border-indigo-200 text-indigo-950 font-medium'
                    : 'bg-white border-transparent hover:border-slate-200 hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 overflow-hidden mr-1">
                  <div
                    className={`p-1.5 rounded shrink-0 ${
                      isActive ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                  </div>
                  <div className="overflow-hidden">
                    <p
                      className="text-xs truncate font-medium"
                      title={doc.filename}
                    >
                      {doc.filename}
                    </p>
                    <p className="text-[10px] text-slate-400 font-mono">
                      {doc.page_count} Hal • {(doc.file_size_bytes / (1024 * 1024)).toFixed(1)} MB
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={(e) => handleDelete(doc.id, e)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 rounded transition cursor-pointer"
                    title="Hapus Dokumen"
                    aria-label="Hapus Dokumen"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
