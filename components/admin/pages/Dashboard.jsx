'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FiAward,
  FiBriefcase,
  FiCpu,
  FiEdit,
  FiFileText,
  FiMail,
  FiMessageSquare,
  FiPlus,
  FiRefreshCw,
} from 'react-icons/fi';
import { dashboardApi } from '@/lib/adminApi/endpoints';
import axiosClient from '@/lib/adminApi/axiosClient';
import { useAdminToast } from '@/context/AdminToastContext';
import { useAuth } from '@/context/AdminAuthContext';

export default function Dashboard() {
  const { admin } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [ragStatus, setRagStatus] = useState({ count: 0, lastSyncedAt: null });
  const [syncingRag, setSyncingRag] = useState(false);
  const toast = useAdminToast();

  useEffect(() => {
    Promise.all([
      dashboardApi.stats().then((res) => setStats(res.data)),
      axiosClient
        .get('/admin/rag/sync')
        .then((res) => setRagStatus(res.data?.data || { count: 0, lastSyncedAt: null }))
        .catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  const handleSyncRag = async () => {
    setSyncingRag(true);
    try {
      const res = await axiosClient.post('/admin/rag/sync');
      const data = res.data?.data;
      setRagStatus({ count: data?.count ?? 0, lastSyncedAt: data?.syncedAt || new Date().toISOString() });
      toast.success(`RAG synced (${data?.count ?? 0} chunks indexed)`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to sync RAG knowledge base.');
    } finally {
      setSyncingRag(false);
    }
  };

  if (loading) return <p className="text-muted">Loading overview…</p>;

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Overview</h1>
          <p className="mt-1 text-sm text-muted">
            Welcome back{admin?.email ? `, ${admin.email}` : ''}. Here&apos;s what&apos;s happening today.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/admin/notes" className="btn-secondary inline-flex items-center gap-1.5">
            <FiFileText size={14} /> New Note
          </Link>
          <Link href="/admin/blog" className="btn-secondary inline-flex items-center gap-1.5">
            <FiEdit size={14} /> New Post
          </Link>
          <Link href="/admin/projects" className="btn-primary inline-flex items-center gap-1.5">
            <FiPlus size={14} /> Add Project
          </Link>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-medium text-muted">
            <span>Total Projects</span>
            <FiBriefcase size={16} />
          </div>
          <div>
            <p className="text-3xl font-semibold text-ink">{stats?.projects?.total ?? 0}</p>
            <p className="mt-2 text-xs font-medium text-emerald-600">
              +{stats?.projects?.thisMonth ?? 0} this month
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {stats?.projects?.visible ?? 0} visible projects
            </p>
          </div>
        </div>

        <div className="card flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-medium text-muted">
            <span>Published Blogs</span>
            <FiFileText size={16} />
          </div>
          <div>
            <p className="text-3xl font-semibold text-ink">{stats?.blogs?.published ?? 0}</p>
            <p className="mt-2 text-xs font-medium text-emerald-600">
              +{stats?.blogs?.thisMonth ?? 0} this month
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {stats?.blogs?.drafts ?? 0} draft blogs
            </p>
          </div>
        </div>

        <div className="card flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-medium text-muted">
            <span>Testimonials</span>
            <FiMessageSquare size={16} />
          </div>
          <div>
            <p className="text-3xl font-semibold text-ink">{stats?.testimonials?.total ?? 0}</p>
            <p className="mt-2 text-xs text-muted">
              {stats?.testimonials?.pending ?? 0} pending review
            </p>
          </div>
        </div>

        <div className="card flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-medium text-muted">
            <span>Certificates</span>
            <FiAward size={16} />
          </div>
          <div>
            <p className="text-3xl font-semibold text-ink">{stats?.certificates ?? 0}</p>
            <Link
              href="/admin/certificates"
              className="mt-2 inline-block text-xs font-medium text-emerald-600 hover:underline"
            >
              Manage certificates
            </Link>
          </div>
        </div>

        <div className="card flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-medium text-muted">
            <span>Drafts</span>
            <FiEdit size={16} />
          </div>
          <div>
            <p className="text-3xl font-semibold text-ink">{stats?.drafts ?? 0}</p>
            <p className="mt-2 text-xs text-muted">Across all content</p>
          </div>
        </div>

        <div className="card flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-medium text-muted">
            <span>Unread Messages</span>
            <FiMail size={16} />
          </div>
          <div>
            <p className="text-3xl font-semibold text-ink">{stats?.unreadMessages ?? 0}</p>
            <Link
              href="/admin/messages"
              className="mt-2 inline-block text-xs font-medium text-emerald-600 hover:underline"
            >
              View inbox
            </Link>
          </div>
        </div>
      </div>

      {/* RAG AI Knowledge Base Sync Card */}
      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center border border-[#DCD9D1] bg-[#E9E5DC]/50 text-[#22221F]">
            <FiCpu size={17} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ink">
              AI Knowledge Base (Supabase RAG)
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              {ragStatus.count} indexed chunks
              {ragStatus.lastSyncedAt
                ? ` · Last synced ${new Date(ragStatus.lastSyncedAt).toLocaleString()}`
                : ' · Not synced yet'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSyncRag}
          disabled={syncingRag}
          className="btn-primary inline-flex items-center gap-2 disabled:opacity-60"
        >
          <FiRefreshCw size={14} className={syncingRag ? 'animate-spin' : ''} />
          {syncingRag ? 'Syncing…' : 'Sync Now'}
        </button>
      </div>
    </div>
  );
}
