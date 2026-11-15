import React from 'react';
import { BookOpen, ArrowLeft, FileText } from 'lucide-react';
import type { DocumentItem } from '../types';
import { ProfileDropdown } from './ProfileDropdown';

interface NavbarProps {
  activeDoc: DocumentItem | null;
  userEmail?: string | null;
  memberId?: string;
  documentsCount?: number;
  onLogout?: () => void;
  onBackToLanding?: () => void;
  onOpenDashboard?: () => void;
  onOpenSettings?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeDoc,
  userEmail,
  memberId,
  documentsCount = 0,
  onLogout,
  onBackToLanding,
  onOpenDashboard,
  onOpenSettings,
}) => {
  return (
    <header className="h-14 border-b border-slate-200/80 bg-white/95 backdrop-blur-xs px-4 md:px-6 flex items-center justify-between sticky top-0 z-30 shrink-0">
      <div className="flex items-center gap-3">
        {onBackToLanding && (
          <button
            onClick={onBackToLanding}
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            title="Kembali ke Beranda"
            aria-label="Kembali ke Beranda"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}
        <div 
          onClick={onBackToLanding}
          className="flex items-center gap-2.5 cursor-pointer group"
          title="Ke Beranda"
        >
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shrink-0 shadow-2xs group-hover:bg-indigo-700 transition-colors">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="flex items-center gap-2">
            <h1 className="font-semibold text-slate-900 text-sm tracking-tight">Konco-Sinauku</h1>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
              Workspace
            </span>
          </div>
        </div>

        {activeDoc && (
          <div className="hidden lg:flex items-center gap-2 ml-4 pl-4 border-l border-slate-200 text-xs text-slate-500">
            <FileText className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-medium text-slate-700 truncate max-w-xs">{activeDoc.filename}</span>
            <span className="tabular-nums text-slate-400">({activeDoc.page_count} Hal)</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        {/* Navigasi cepat ke Beranda */}
        {onBackToLanding && (
          <button
            onClick={onBackToLanding}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <span>Beranda</span>
          </button>
        )}

        {/* Profile Dropdown */}
        {userEmail && (
          <ProfileDropdown
            userEmail={userEmail}
            memberId={memberId || 'MBR-GUEST'}
            documentsCount={documentsCount}
            onOpenDashboard={onOpenDashboard || (() => {})}
            onOpenSettings={onOpenSettings || (() => {})}
            onLogout={onLogout || (() => {})}
            onNavigateHome={onBackToLanding}
            isWorkspace={true}
          />
        )}
      </div>
    </header>
  );
};
