'use client';
import { useState } from 'react';
import { FiMenu, FiMoon, FiRefreshCw, FiSun } from 'react-icons/fi';
import axiosClient from '@/lib/adminApi/axiosClient';
import { useAuth } from '@/context/AdminAuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useAdminToast } from '@/context/AdminToastContext';

export default function Topbar({ onMenuClick = () => {} }) {
  const { admin } = useAuth();
  const { mode, toggle } = useTheme();
  const toast = useAdminToast();
  const [syncing, setSyncing] = useState(false);

  const handleQuickSync = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const res = await axiosClient.post('/admin/rag/sync');
      const count = res.data?.data?.count ?? 0;
      const provider = res.data?.data?.provider === 'gemini' ? 'Gemini' : 'Local fallback';
      toast.success(`Moana synced (${count} chunks · ${provider})`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to sync Moana knowledge base.');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <header className="flex h-16 items-center justify-between border-b border-[#DCD9D1] bg-[#F6F4EF] px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="p-1.5 text-[#22221F] md:hidden"
          aria-label="Open navigation menu"
        >
          <FiMenu size={20} />
        </button>
        <div className="hidden text-xs font-medium uppercase tracking-[0.16em] text-[#89877F] sm:block">
          Administration
        </div>
      </div>
      <div className="flex items-center gap-2 sm:gap-3">
        <div className="group relative">
          <button
            type="button"
            onClick={toggle}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCD9D1] text-[#89877F] transition-colors hover:border-[#22221F] hover:text-[#22221F]"
            aria-label={mode === 'dark' ? 'Switch to light theme (Ctrl+Alt+L)' : 'Switch to dark theme (Ctrl+Alt+L)'}
          >
            {mode === 'dark' ? <FiSun size={15} /> : <FiMoon size={15} />}
          </button>
          <span
            role="tooltip"
            className="pointer-events-none absolute right-0 top-full z-50 mt-2 whitespace-nowrap border border-[#DCD9D1] bg-[#F6F4EF] px-2.5 py-1 text-[11px] font-medium text-[#22221F] opacity-0 shadow-sm transition-opacity duration-150 group-hover:opacity-100"
          >
            {mode === 'dark' ? 'Light mode' : 'Dark mode'} · Ctrl+Alt+L
          </span>
        </div>
        <span className="hidden text-xs font-medium text-[#89877F] sm:inline">
          {admin?.email || admin?.name}
        </span>
        <button
          type="button"
          onClick={handleQuickSync}
          disabled={syncing}
          title="Sync Moana AI knowledge base"
          aria-label="Sync Moana"
          className="inline-flex items-center gap-1.5 whitespace-nowrap border border-[#DCD9D1] px-2.5 py-1.5 text-xs font-medium text-[#22221F] transition-colors hover:border-[#22221F] hover:bg-[#E9E5DC]/40 disabled:opacity-60 sm:px-3"
        >
          <FiRefreshCw size={13} className={syncing ? 'animate-spin' : ''} />
          <span className="hidden sm:inline">{syncing ? 'Syncing…' : 'Sync Moana'}</span>
        </button>
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 whitespace-nowrap border border-[#DCD9D1] px-2.5 py-1.5 text-xs font-medium text-[#22221F] transition-colors hover:border-[#22221F] hover:bg-[#E9E5DC]/40 sm:gap-1.5 sm:px-3"
        >
          <span className="hidden sm:inline">View Site</span>
          <span className="sm:hidden">Site</span>
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    </header>
  );
}
