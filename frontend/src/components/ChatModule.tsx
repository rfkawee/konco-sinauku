import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2, Bookmark, Trash2 } from 'lucide-react';
import type { DocumentItem, ChatMessage } from '../types';
import { sendChatStreaming, fetchChatHistory, clearChatHistory } from '../lib/api';

interface ChatModuleProps {
  document: DocumentItem | null;
  onJumpToPage: (pageNumber: number) => void;
}

export const ChatModule: React.FC<ChatModuleProps> = ({ document, onJumpToPage }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputQuestion, setInputQuestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Muat riwayat chat dari server khusus untuk member_id aktif & dokumen ini
  useEffect(() => {
    let isMounted = true;
    if (document) {
      const loadHistory = async () => {
        try {
          const history = await fetchChatHistory(document.id);
          if (isMounted) {
            if (history && history.length > 0) {
              setMessages(history);
            } else {
              setMessages([
                {
                  id: 'welcome',
                  role: 'assistant',
                  content: `Halo! Saya Asisten Akademis Konco-Sinauku. Dokumen **${document.filename}** (${document.page_count} halaman) telah siap dipelajari. Tanyakan konsep, rumus, atau materi apa pun yang ingin Anda diskusikan.`,
                  citations: [],
                },
              ]);
            }
          }
        } catch (err) {
          console.error('Error fetching chat history:', err);
        }
      };
      loadHistory();
    } else {
      setMessages([]);
    }
    return () => {
      isMounted = false;
    };
  }, [document?.id]);

  const handleClearChat = async () => {
    if (!document) return;
    if (window.confirm('Bersihkan riwayat percakapan untuk materi ini?')) {
      await clearChatHistory(document.id);
      setMessages([
        {
          id: 'welcome',
          role: 'assistant',
          content: `Riwayat percakapan telah dibersihkan. Silakan ajukan pertanyaan baru seputar dokumen **${document.filename}**.`,
          citations: [],
        },
      ]);
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputQuestion.trim() || !document || isLoading) return;

    const userText = inputQuestion.trim();
    setInputQuestion('');

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: userText,
    };

    const assistantMsgId = (Date.now() + 1).toString();
    const assistantMsg: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      citations: [],
      isStreaming: true,
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setIsLoading(true);

    await sendChatStreaming(
      document.id,
      userText,
      (token) => {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMsgId
              ? { ...msg, content: msg.content + token }
              : msg
          )
        );
      },
      (citations) => {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMsgId
              ? { ...msg, citations, isStreaming: false }
              : msg
          )
        );
        setIsLoading(false);
      },
      (errorMsg) => {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMsgId
              ? { ...msg, content: `Terjadi kendala: ${errorMsg}`, isStreaming: false }
              : msg
          )
        );
        setIsLoading(false);
      }
    );
  };

  // Helper untuk merender tag [Halaman X] menjadi tombol modern yang melompatkan PDF
  const renderMessageContent = (content: string) => {
    const parts = content.split(/(\[Halaman\s+\d+\])/g);
    return parts.map((part, i) => {
      const match = part.match(/\[Halaman\s+(\d+)\]/);
      if (match) {
        const pageNum = parseInt(match[1]);
        return (
          <button
            key={i}
            onClick={() => onJumpToPage(pageNum)}
            className="inline-flex items-center gap-1 mx-1 px-1.5 py-0.5 rounded border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 font-mono text-[11px] font-semibold transition-colors cursor-pointer"
            title={`Buka Halaman ${pageNum} di PDF`}
          >
            <Bookmark className="w-3 h-3 text-indigo-600" />
            <span>[Hal {pageNum}]</span>
          </button>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  if (!document) {
    return (
      <div className="h-full flex items-center justify-center p-8 text-center text-slate-400 text-xs">
        Pilih materi terlebih dahulu untuk memulai sesi Tanya Jawab.
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Sub-bar Riwayat Chat */}
      <div className="px-4 py-2 bg-slate-50/60 border-b border-slate-200/80 flex items-center justify-between text-xs text-slate-500 shrink-0">
        <span className="font-medium text-slate-600 text-[11px] truncate max-w-[200px]">
          Riwayat Diskusi ({messages.filter(m => m.id !== 'welcome').length} pesan)
        </span>
        {messages.filter(m => m.id !== 'welcome').length > 0 && (
          <button
            onClick={handleClearChat}
            className="flex items-center gap-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer text-[11px] font-medium"
            title="Bersihkan riwayat percakapan materi ini"
          >
            <Trash2 className="w-3 h-3" />
            <span>Bersihkan</span>
          </button>
        )}
      </div>

      {/* Area Obrolan */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 text-xs font-semibold ${
                  isUser ? 'bg-slate-900 text-white' : 'bg-indigo-600 text-white shadow-2xs'
                }`}
              >
                {isUser ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
              </div>

              <div
                className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  isUser
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-50 border border-slate-200 text-slate-800'
                }`}
              >
                <div className="whitespace-pre-wrap">{renderMessageContent(msg.content)}</div>

                {msg.isStreaming && (
                  <span className="inline-block w-1.5 h-3.5 bg-indigo-600 ml-1 animate-pulse align-middle" />
                )}

                {/* Sitasi Lampiran Jika Ada */}
                {msg.citations && msg.citations.length > 0 && (
                  <div className="mt-2.5 pt-2 border-t border-slate-200/80 flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] text-slate-400 font-medium">Halaman Dokumen Terkait:</span>
                    {msg.citations.map((page, idx) => (
                      <button
                        key={idx}
                        onClick={() => onJumpToPage(page)}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-mono text-[10px] font-medium transition-colors cursor-pointer"
                        title={`Buka Halaman ${page}`}
                      >
                        <Bookmark className="w-2.5 h-2.5 text-indigo-600" />
                        <span>Hal {page}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Form Input Pertanyaan Modern */}
      <form
        onSubmit={handleSend}
        className="p-3 border-t border-slate-200 bg-white flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={inputQuestion}
          onChange={(e) => setInputQuestion(e.target.value)}
          placeholder="Tanyakan materi berdasarkan dokumen ini..."
          disabled={isLoading}
          className="flex-1 px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-white focus:bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-indigo-500 transition-colors"
        />

        <button
          type="submit"
          disabled={!inputQuestion.trim() || isLoading}
          className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:hover:bg-indigo-600 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
        >
          {isLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          <span>Kirim</span>
        </button>
      </form>
    </div>
  );
};
