import React, { useState } from 'react';
import { Award, CheckCircle, XCircle, Sparkles, Loader2, Bookmark, RefreshCw } from 'lucide-react';
import type { DocumentItem, QuizQuestion, QuizSubmitResponse } from '../types';
import { fetchQuiz, submitQuizAnswers } from '../lib/api';

interface QuizModuleProps {
  document: DocumentItem | null;
  onJumpToPage: (pageNumber: number) => void;
}

export const QuizModule: React.FC<QuizModuleProps> = ({ document, onJumpToPage }) => {
  const [selectedTopic, setSelectedTopic] = useState<string>('Semua Bagian Dokumen');
  const [customTopic, setCustomTopic] = useState<string>('');
  const [numQuestions, setNumQuestions] = useState<number>(5);

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [quizResult, setQuizResult] = useState<QuizSubmitResponse | null>(null);

  const handleGenerateQuiz = async () => {
    if (!document) return;
    setLoading(true);
    setErrorMsg(null);
    setQuizResult(null);
    setUserAnswers({});

    const activeTopic = selectedTopic === 'Kustom' ? customTopic.trim() || 'Topik Pilihan' : selectedTopic;

    try {
      const res = await fetchQuiz(document.id, activeTopic, numQuestions);
      setQuestions(res.questions);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat kuis.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (questionId: number, optionLetter: string) => {
    if (quizResult) return; // Kuis sudah disubmit, tidak bisa diganti
    setUserAnswers((prev) => ({
      ...prev,
      [questionId]: optionLetter,
    }));
  };

  const handleSubmitAll = async () => {
    if (!document || questions.length === 0) return;

    // Cek apakah ada soal yang belum dijawab
    const unansweredCount = questions.filter((q) => !userAnswers[q.id]).length;
    if (unansweredCount > 0) {
      if (!confirm(`Terdapat ${unansweredCount} butir soal yang belum dijawab. Tetap kirim jawaban sekarang?`)) {
        return;
      }
    }

    setSubmitting(true);
    try {
      const payloadAnswers = questions.map((q) => ({
        question_id: q.id,
        user_answer: userAnswers[q.id] || null,
      }));

      const activeTopic = selectedTopic === 'Kustom' ? customTopic || 'Topik Pilihan' : selectedTopic;
      const result = await submitQuizAnswers(document.id, activeTopic, payloadAnswers, questions);
      setQuizResult(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal mengevaluasi kuis.';
      alert(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (!document) {
    return (
      <div className="h-full flex items-center justify-center p-8 text-center text-slate-400 text-xs">
        Pilih materi terlebih dahulu untuk membuka modul kuis evaluasi.
      </div>
    );
  }

  const topicOptions = ['Semua Bagian Dokumen', ...(document.topics || []), 'Kustom'];

  return (
    <div className="h-full flex flex-col bg-slate-50/50 overflow-y-auto p-4 space-y-4">
      {/* Konfigurasi Kuis Modern */}
      <div className="bg-white rounded-xl p-4 border border-slate-200">
        <h2 className="text-xs font-bold text-slate-900 flex items-center gap-1.5 mb-3">
          <Award className="w-3.5 h-3.5 text-indigo-600" />
          <span>Pengaturan Kuis Pilihan Ganda</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
          {/* Pilih Topik */}
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Topik / Bab Materi:
            </label>
            <select
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value)}
              disabled={loading || submitting}
              className="w-full py-1.5 px-2.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-hidden focus:border-indigo-500"
            >
              {topicOptions.map((top, idx) => (
                <option key={idx} value={top}>
                  {top}
                </option>
              ))}
            </select>
          </div>

          {/* Jumlah Soal */}
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Jumlah Butir Soal:
            </label>
            <div className="flex items-center gap-2">
              {[3, 5, 10].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setNumQuestions(num)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium font-mono tabular-nums transition-colors cursor-pointer border ${
                    numQuestions === num
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {num} Soal
                </button>
              ))}
            </div>
          </div>
        </div>

        {selectedTopic === 'Kustom' && (
          <div className="mb-3">
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Tulis Topik Kustom:
            </label>
            <input
              type="text"
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="Contoh: Mekanisme Difusi dan Osmosis"
              className="w-full py-1.5 px-3 text-xs border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-hidden focus:border-indigo-500"
            />
          </div>
        )}

        <button
          onClick={handleGenerateQuiz}
          disabled={loading || submitting}
          className="w-full py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Menyusun Soal Berdasarkan Materi...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              <span>{questions.length > 0 ? 'Buat Ulang Kuis' : 'Buat Soal Kuis Sekarang'}</span>
            </>
          )}
        </button>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          {errorMsg}
        </div>
      )}

      {/* Banner Hasil Kuis Pasca Submit */}
      {quizResult && (
        <div className="bg-white border border-emerald-300 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>Skor: {quizResult.percentage}% ({quizResult.correct_count} / {quizResult.total_questions} Benar)</span>
              </h3>
              <p className="text-xs text-slate-600 mt-1">{quizResult.message}</p>
            </div>
            <button
              onClick={handleGenerateQuiz}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3 text-slate-500" />
              <span>Latihan Lagi</span>
            </button>
          </div>
        </div>
      )}

      {/* Daftar Soal */}
      {questions.length > 0 && (
        <div className="space-y-3">
          {questions.map((q, idx) => {
            const detail = quizResult?.details.find((d) => d.question_id === q.id);
            const userChoice = userAnswers[q.id];

            return (
              <div
                key={q.id}
                className={`p-4 rounded-xl border bg-white transition-all ${
                  detail
                    ? detail.is_correct
                      ? 'border-emerald-300/80 bg-emerald-50/10'
                      : 'border-rose-300/80 bg-rose-50/10'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h4 className="font-semibold text-xs text-slate-900 leading-snug">
                    <span className="text-indigo-600 font-mono mr-1.5 font-bold">#{idx + 1}</span>
                    {q.question}
                  </h4>
                  {detail && (
                    <span className="shrink-0">
                      {detail.is_correct ? (
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-500" />
                      )}
                    </span>
                  )}
                </div>

                {/* 4 Opsi Jawaban */}
                <div className="space-y-1.5 mt-2.5">
                  {q.options.map((opt, oIdx) => {
                    const letter = opt.trim().substring(0, 1).toUpperCase();
                    const isSelected = userChoice === letter;
                    let optionClass = 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700';

                    if (detail) {
                      if (letter === detail.correct_answer) {
                        optionClass = 'border-emerald-500 bg-emerald-50/80 text-emerald-950 font-semibold';
                      } else if (isSelected && !detail.is_correct) {
                        optionClass = 'border-rose-300 bg-rose-50/80 text-rose-900 line-through opacity-80';
                      } else {
                        optionClass = 'border-slate-100 bg-slate-50/50 text-slate-400';
                      }
                    } else if (isSelected) {
                      optionClass = 'border-indigo-600 bg-indigo-50/60 text-indigo-950 font-semibold ring-1 ring-indigo-500';
                    }

                    return (
                      <div
                        key={oIdx}
                        onClick={() => handleSelectOption(q.id, letter)}
                        className={`p-2.5 rounded-lg border text-xs flex items-start gap-2.5 transition-colors ${optionClass} ${
                          quizResult ? 'cursor-default' : 'cursor-pointer'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded flex items-center justify-center font-mono text-[11px] font-bold shrink-0 ${
                            isSelected && !quizResult
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {letter}
                        </span>
                        <span className="flex-1 leading-relaxed">{opt}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Detail Pembahasan Pasca Submit */}
                {detail && (
                  <div className="mt-3 pt-3 border-t border-slate-100 space-y-2 text-xs">
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 leading-relaxed">
                      <span className="font-semibold text-slate-900 block mb-1">Pembahasan Akademis:</span>
                      {detail.explanation}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-400">Rujukan Pembuktian:</span>
                      <button
                        onClick={() => onJumpToPage(detail.relevant_page)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-mono text-[11px] font-semibold transition-colors cursor-pointer"
                        title={`Buka Halaman ${detail.relevant_page} di PDF`}
                      >
                        <Bookmark className="w-3 h-3 text-indigo-600" />
                        <span>[Halaman {detail.relevant_page}]</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Tombol Submit Semua Jawaban */}
          {!quizResult && (
            <div className="pt-2">
              <button
                onClick={handleSubmitAll}
                disabled={submitting}
                className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Mengevaluasi Jawaban...</span>
                  </>
                ) : (
                  <span>Submit Semua Jawaban</span>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
