import React, { useState, useEffect } from 'react';
import { MessageSquare, FileText, Award, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
import { AuthModal } from './components/AuthModal';
import { DashboardModal } from './components/DashboardModal';
import { SettingsModal } from './components/SettingsModal';
import { LogoutModal } from './components/LogoutModal';
import { DocumentSidebar } from './components/DocumentSidebar';
import { PDFViewerPanel } from './components/PDFViewerPanel';
import { ChatModule } from './components/ChatModule';
import { SummaryModule } from './components/SummaryModule';
import { QuizModule } from './components/QuizModule';
import type { DocumentItem } from './types';
import { fetchDocuments, uploadDocument } from './lib/api';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import { getMemberId, setMemberId, clearMemberId, generateMemberId } from './lib/auth';

export const App: React.FC = () => {
  const [view, setView] = useState<'landing' | 'workspace'>('landing');
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [activeDoc, setActiveDoc] = useState<DocumentItem | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'chat' | 'summary' | 'quiz'>('chat');

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [isDashboardOpen, setIsDashboardOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
  
  // Ambil email & Member ID dari localStorage agar sesi tidak hilang saat refresh
  const [userEmail, setUserEmail] = useState<string | null>(() => {
    return localStorage.getItem('konco_user_email') || null;
  });
  const [memberId, setMemberIdState] = useState<string>(() => {
    return getMemberId();
  });

  // State untuk menyimpan file sementara saat user mengunggah sebelum login
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [isAutoUploading, setIsAutoUploading] = useState(false);

  const loadDocuments = async () => {
    try {
      const docs = await fetchDocuments();
      setDocuments(docs);
      if (docs.length > 0) {
        if (!activeDoc || !docs.some(d => d.id === activeDoc.id)) {
          setActiveDoc(docs[0]);
        }
      } else {
        setActiveDoc(null);
      }
    } catch (err) {
      console.error('Error fetching documents:', err);
    }
  };

  useEffect(() => {
    // 1. Pulihkan sesi aktif dari Supabase (khususnya setelah redirect login Google OAuth atau reload)
    const initAuthSession = async () => {
      if (isSupabaseConfigured) {
        try {
          const { data: { session }, error } = await supabase.auth.getSession();
          if (error) {
            console.error('Error fetching Supabase session:', error);
          }
          if (session?.user?.email) {
            const email = session.user.email;
            const newMemberId = generateMemberId(email, session.user.id);
            setUserEmail(email);
            setMemberId(newMemberId);
            setMemberIdState(newMemberId);
            localStorage.setItem('konco_user_email', email);
            loadDocuments();
          }
        } catch (err) {
          console.error('Failed to init auth session:', err);
        }
      }
    };

    initAuthSession();

    // 2. Pasang realtime auth listener dari Supabase
    let authSub: { unsubscribe: () => void } | null = null;
    if (isSupabaseConfigured) {
      const { data } = supabase.auth.onAuthStateChange((event, session) => {
        if (session?.user?.email) {
          const email = session.user.email;
          const newMemberId = generateMemberId(email, session.user.id);
          setUserEmail(email);
          setMemberId(newMemberId);
          setMemberIdState(newMemberId);
          localStorage.setItem('konco_user_email', email);
          loadDocuments();
        } else if (event === 'SIGNED_OUT') {
          clearMemberId();
          setMemberIdState('MBR-GUEST');
          setUserEmail(null);
          localStorage.removeItem('konco_user_email');
          loadDocuments();
        }
      });
      authSub = data.subscription;
    }

    loadDocuments();

    return () => {
      if (authSub) {
        authSub.unsubscribe();
      }
    };
  }, []);

  const handleSelectDoc = (doc: DocumentItem) => {
    setActiveDoc(doc);
    setCurrentPage(1);
  };

  const handleOpenAuth = (noticeMsg?: string) => {
    setAuthNotice(noticeMsg || null);
    setIsAuthOpen(true);
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured) {
      try {
        await supabase.auth.signOut();
      } catch (err) {
        console.error('Error signing out from Supabase:', err);
      }
    }
    clearMemberId();
    setMemberIdState('MBR-GUEST');
    localStorage.removeItem('konco_user_email');
    setUserEmail(null);
    setActiveDoc(null);
    setView('landing');
    loadDocuments();
  };

  const handleFileSelectedPreAuth = (file: File) => {
    setPendingFile(file);
    setAuthNotice(`File "${file.name}" siap diproses. Silakan masuk terlebih dahulu untuk langsung membuka materi di ruang belajar.`);
    setIsAuthOpen(true);
  };

  const handleAuthSuccess = async (email: string) => {
    const newMemberId = generateMemberId(email);
    setUserEmail(email);
    setMemberId(newMemberId);
    setMemberIdState(newMemberId);
    localStorage.setItem('konco_user_email', email);
    setIsAuthOpen(false);
    setAuthNotice(null);
    loadDocuments();

    if (pendingFile) {
      const fileToUpload = pendingFile;
      setPendingFile(null);
      setIsAutoUploading(true);

      try {
        const newDoc = await uploadDocument(fileToUpload);
        setDocuments((prev) => [newDoc, ...prev.filter((d) => d.id !== newDoc.id)]);
        setActiveDoc(newDoc);
        setCurrentPage(1);
        setView('workspace');
      } catch (err: unknown) {
        console.error('Auto upload error:', err);
        const msg = err instanceof Error ? err.message : 'Gagal mengunggah file PDF setelah login.';
        alert(msg);
      } finally {
        setIsAutoUploading(false);
      }
    }
  };

  const handleUploadSuccess = (newDoc: DocumentItem) => {
    setDocuments((prev) => [newDoc, ...prev.filter((d) => d.id !== newDoc.id)]);
    setActiveDoc(newDoc);
    setCurrentPage(1);
    setView('workspace');
  };

  const handleOpenWorkspace = (doc?: DocumentItem) => {
    if (doc) {
      setActiveDoc(doc);
      setCurrentPage(1);
    } else if (documents.length > 0 && !activeDoc) {
      setActiveDoc(documents[0]);
    }
    setView('workspace');
  };

  const handleJumpToPage = (pageNum: number) => {
    setCurrentPage(pageNum);
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-white font-sans text-slate-900">
      {view === 'landing' ? (
        <div className="flex-1 overflow-y-auto">
          <LandingPage
            userEmail={userEmail}
            memberId={memberId}
            documents={documents}
            onOpenAuth={handleOpenAuth}
            onLogout={() => setIsLogoutConfirmOpen(true)}
            onUploadSuccess={handleUploadSuccess}
            onOpenWorkspace={handleOpenWorkspace}
            onFileSelectedPreAuth={handleFileSelectedPreAuth}
            isAutoUploading={isAutoUploading}
            onOpenDashboard={() => setIsDashboardOpen(true)}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        </div>
      ) : (
        <>
          {/* Navbar Workspace Minimalis */}
          <Navbar
            activeDoc={activeDoc}
            userEmail={userEmail}
            memberId={memberId}
            documentsCount={documents.length}
            onLogout={() => setIsLogoutConfirmOpen(true)}
            onBackToLanding={() => setView('landing')}
            onOpenDashboard={() => setIsDashboardOpen(true)}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />

          {/* Main Workspace Dual-Panel */}
          <div className="flex-1 flex overflow-hidden">
            {/* Sidebar Perpustakaan Materi */}
            {isSidebarOpen && (
              <DocumentSidebar
                documents={documents}
                activeDoc={activeDoc}
                onSelectDoc={handleSelectDoc}
                onRefreshDocs={loadDocuments}
              />
            )}

            {/* Split-Screen 50:50 Dual View */}
            <main className="flex-1 flex flex-col md:flex-row overflow-hidden bg-white">
              {/* Panel Kiri: In-App PDF Viewer (50%) */}
              <div className="w-full md:w-1/2 h-1/2 md:h-full border-b md:border-b-0 md:border-r border-slate-200 flex flex-col overflow-hidden relative">
                {/* Tombol Sidebar Toggle di Sudut Kiri PDF Panel */}
                <div className="absolute top-2.5 left-2.5 z-20">
                  <button
                    onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                    className="p-1 rounded bg-white/90 hover:bg-white text-slate-500 hover:text-slate-900 border border-slate-200 shadow-2xs transition-colors cursor-pointer"
                    title={isSidebarOpen ? 'Sembunyikan Sidebar' : 'Tampilkan Sidebar'}
                    aria-label={isSidebarOpen ? 'Sembunyikan Sidebar' : 'Tampilkan Sidebar'}
                  >
                    {isSidebarOpen ? <PanelLeftClose className="w-3.5 h-3.5" /> : <PanelLeftOpen className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div className="flex-1 h-full pl-8">
                  <PDFViewerPanel
                    document={activeDoc}
                    currentPage={currentPage}
                    onPageChange={setCurrentPage}
                  />
                </div>
              </div>

              {/* Panel Kanan: 3 Modul Belajar dengan Floating Island Header (50%) */}
              <div className="w-full md:w-1/2 h-1/2 md:h-full flex flex-col overflow-hidden bg-white relative">
                {/* FLOATING ISLAND HEADER TAB SWITCHER */}
                <div className="h-12 border-b border-slate-200/80 px-4 flex items-center justify-center shrink-0 bg-white/90 backdrop-blur-xs">
                  <div className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-lg border border-slate-200/70 shadow-2xs">
                    <button
                      onClick={() => setActiveTab('chat')}
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                        activeTab === 'chat'
                          ? 'bg-white text-indigo-600 shadow-2xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Tanya Jawab</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('summary')}
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                        activeTab === 'summary'
                          ? 'bg-white text-indigo-600 shadow-2xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Ringkasan</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('quiz')}
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                        activeTab === 'quiz'
                          ? 'bg-white text-indigo-600 shadow-2xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>Kuis Evaluasi</span>
                    </button>
                  </div>
                </div>

                {/* Konten Modul Terpilih (Persistent Tab Memory) */}
                <div className="flex-1 overflow-hidden bg-white relative">
                  <div className={`h-full w-full ${activeTab === 'chat' ? 'block' : 'hidden'}`}>
                    <ChatModule
                      document={activeDoc}
                      onJumpToPage={handleJumpToPage}
                    />
                  </div>

                  <div className={`h-full w-full ${activeTab === 'summary' ? 'block' : 'hidden'}`}>
                    <SummaryModule
                      document={activeDoc}
                    />
                  </div>

                  <div className={`h-full w-full ${activeTab === 'quiz' ? 'block' : 'hidden'}`}>
                    <QuizModule
                      document={activeDoc}
                      onJumpToPage={handleJumpToPage}
                    />
                  </div>
                </div>
              </div>
            </main>
          </div>
        </>
      )}

      {/* Modal Autentikasi Terpusat */}
      <AuthModal
        isOpen={isAuthOpen}
        notice={authNotice}
        onClose={() => {
          setIsAuthOpen(false);
          setAuthNotice(null);
          setPendingFile(null);
        }}
        onSuccess={handleAuthSuccess}
      />

      {/* Modal Dashboard Belajar */}
      <DashboardModal
        isOpen={isDashboardOpen}
        onClose={() => setIsDashboardOpen(false)}
        userEmail={userEmail}
        memberId={memberId}
        documents={documents}
      />

      {/* Modal Pengaturan */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        userEmail={userEmail}
        memberId={memberId}
      />

      {/* Modal Konfirmasi Keluar (Logout) */}
      <LogoutModal
        isOpen={isLogoutConfirmOpen}
        onClose={() => setIsLogoutConfirmOpen(false)}
        onConfirm={handleLogout}
        userEmail={userEmail}
      />
    </div>
  );
};

export default App;
