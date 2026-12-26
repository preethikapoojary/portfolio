'use client';

import { useEffect, useState } from 'react';
import {
  FiArrowDown,
  FiArrowUp,
  FiCopy,
  FiPlus,
  FiRefreshCw,
  FiSave,
  FiTrash2,
} from 'react-icons/fi';
import axiosClient from '@/lib/adminApi/axiosClient';
import { settingsApi } from '@/lib/adminApi/endpoints';
import { useAdminToast } from '@/context/AdminToastContext';

const DEFAULT_MOANA_QUESTIONS = [
  'What projects has Preethika built?',
  'Tell me about her SIH 2026 & Nexathon experience',
  'What happened at The Startup Chase 2.0?',
  'What are her core technical skills?',
  'Tell me about her IEEE AIDE 2026 research study',
  'How can I contact Preethika?',
];

const DEFAULT_MOANA_TAGLINE = 'Portfolio Copilot & Knowledge Navigator';
const DEFAULT_MOANA_SUBTITLE =
  "Ask anything about Preethika Poojary's projects, hackathons, internships, skills, research, or credentials.";
const DEFAULT_MOANA_INTRO =
  "Hi! I'm **Moana**, Preethika Poojary's portfolio AI assistant. Ask me anything about her projects, internships, hackathons, skills, certificates, or blog posts.";
const DEFAULT_MOANA_CLEAR =
  "Conversation cleared. Feel free to ask about Preethika's projects, experience, or tech stack!";

const WEBHOOK_TABLES = [
  'about',
  'site_settings',
  'projects',
  'experience',
  'certificates',
  'blog_posts',
  'testimonials',
];

export default function MoanaPage() {
  const [ragStatus, setRagStatus] = useState({ count: 0, lastSyncedAt: null });
  const [syncing, setSyncing] = useState(false);
  const [settings, setSettings] = useState(null);
  const [questions, setQuestions] = useState(DEFAULT_MOANA_QUESTIONS);
  const [savingQuestions, setSavingQuestions] = useState(false);
  const [copy, setCopy] = useState({
    moanaTagline: DEFAULT_MOANA_TAGLINE,
    moanaSubtitle: DEFAULT_MOANA_SUBTITLE,
    moanaIntro: DEFAULT_MOANA_INTRO,
    moanaClearText: DEFAULT_MOANA_CLEAR,
  });
  const [savingCopy, setSavingCopy] = useState(false);
  const toast = useAdminToast();

  useEffect(() => {
    Promise.all([
      axiosClient
        .get('/admin/rag/sync')
        .then((res) => setRagStatus(res.data?.data || { count: 0, lastSyncedAt: null }))
        .catch(() => {}),
      settingsApi.get().then((res) => {
        const s = res.data;
        setSettings(s);
        const saved = s?.seo?.moanaQuestions;
        if (Array.isArray(saved) && saved.length > 0) {
          setQuestions(saved);
        }
        setCopy({
          moanaTagline: s?.seo?.moanaTagline || DEFAULT_MOANA_TAGLINE,
          moanaSubtitle: s?.seo?.moanaSubtitle || DEFAULT_MOANA_SUBTITLE,
          moanaIntro: s?.seo?.moanaIntro || DEFAULT_MOANA_INTRO,
          moanaClearText: s?.seo?.moanaClearText || DEFAULT_MOANA_CLEAR,
        });
      }),
    ]);
  }, []);

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      const res = await axiosClient.post('/admin/rag/sync');
      const data = res.data?.data;
      setRagStatus({
        count: data?.count ?? 0,
        lastSyncedAt: data?.syncedAt || new Date().toISOString(),
      });
      toast.success(
        `Moana synced (${data?.count ?? 0} chunks · ${
          data?.provider === 'gemini' ? 'Gemini' : 'Local fallback'
        })`
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to sync Moana knowledge base.');
    } finally {
      setSyncing(false);
    }
  };

  const handleSaveQuestions = async (e) => {
    e.preventDefault();
    if (!settings) return;
    setSavingQuestions(true);
    const cleaned = questions.map((q) => String(q || '').trim()).filter(Boolean);
    try {
      const res = await settingsApi.update({
        ...settings,
        seo: {
          ...(settings.seo || {}),
          moanaQuestions: cleaned,
        },
      });
      setSettings(res.data);
      setQuestions(cleaned.length > 0 ? cleaned : DEFAULT_MOANA_QUESTIONS);
      toast.success('Moana starter questions saved');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save Moana questions.');
    } finally {
      setSavingQuestions(false);
    }
  };

  const handleSaveCopy = async (e) => {
    e.preventDefault();
    if (!settings) return;
    setSavingCopy(true);
    try {
      const res = await settingsApi.update({
        ...settings,
        seo: {
          ...(settings.seo || {}),
          moanaTagline: copy.moanaTagline.trim() || DEFAULT_MOANA_TAGLINE,
          moanaSubtitle: copy.moanaSubtitle.trim() || DEFAULT_MOANA_SUBTITLE,
          moanaIntro: copy.moanaIntro.trim() || DEFAULT_MOANA_INTRO,
          moanaClearText: copy.moanaClearText.trim() || DEFAULT_MOANA_CLEAR,
        },
      });
      setSettings(res.data);
      toast.success('Moana copy & intro messages saved');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save Moana copy.');
    } finally {
      setSavingCopy(false);
    }
  };

  const moveQuestion = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= questions.length) return;
    const next = [...questions];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setQuestions(next);
  };

  const webhookUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/rag/webhook`
      : 'https://preethika-poojary.vercel.app/api/rag/webhook';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">✨ Moana — AI Portfolio Assistant</h1>
          <p className="mt-1 text-sm text-muted">
            Manage Moana&apos;s Supabase pgvector knowledge base, database webhooks, and starter questions.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSyncNow}
          disabled={syncing}
          className="btn-primary inline-flex items-center gap-2 disabled:opacity-60"
        >
          <FiRefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
          {syncing ? 'Syncing…' : 'Sync Moana'}
        </button>
      </div>

      {/* RAG Sync & Webhook Status */}
      <section className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-medium text-ink">Knowledge Base &amp; Embeddings</h2>
            <p className="mt-1 text-xs text-muted">
              <strong className="text-ink">{ragStatus.count}</strong> indexed portfolio chunks
              {ragStatus.lastSyncedAt
                ? ` · Last synced ${new Date(ragStatus.lastSyncedAt).toLocaleString()}`
                : ' · Not synced yet'}
            </p>
          </div>
        </div>

        <div className="border-t border-[#DCD9D1] pt-4">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted">
            Supabase Database Webhook URL
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input
              type="text"
              readOnly
              value={webhookUrl}
              className="input min-w-[240px] flex-1 font-mono text-xs"
            />
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(webhookUrl);
                toast.success('Webhook URL copied');
              }}
              className="btn-secondary inline-flex items-center gap-1.5 text-xs"
            >
              <FiCopy size={13} /> Copy
            </button>
          </div>
          <p className="mt-2 text-xs text-muted">
            In <strong>Supabase → Database → Webhooks</strong>, point INSERT/UPDATE/DELETE webhooks for{' '}
            <span className="font-mono text-[11px]">
              {WEBHOOK_TABLES.join(', ')}
            </span>{' '}
            to this POST endpoint.
          </p>
        </div>
      </section>

      {/* Moana Copy & Intro Lines Editor */}
      <form onSubmit={handleSaveCopy} className="card space-y-4">
        <div>
          <h2 className="font-medium text-ink">Moana Copy &amp; Intro Lines</h2>
          <p className="mt-1 text-xs text-muted">
            Edit the tagline, full-screen subtitle, welcome greeting, and reset message shown to visitors.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink">
              Modal Tagline
            </label>
            <input
              type="text"
              className="input w-full"
              value={copy.moanaTagline}
              onChange={(e) => setCopy({ ...copy, moanaTagline: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink">
              Full-Screen Page Subtitle (/moana)
            </label>
            <input
              type="text"
              className="input w-full"
              value={copy.moanaSubtitle}
              onChange={(e) => setCopy({ ...copy, moanaSubtitle: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-ink">
            Welcome Greeting Message (supports **bold**)
          </label>
          <textarea
            rows={2}
            className="input w-full"
            value={copy.moanaIntro}
            onChange={(e) => setCopy({ ...copy, moanaIntro: e.target.value })}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-ink">
            Conversation Cleared Message
          </label>
          <input
            type="text"
            className="input w-full"
            value={copy.moanaClearText}
            onChange={(e) => setCopy({ ...copy, moanaClearText: e.target.value })}
          />
        </div>

        <div className="flex justify-end border-t border-[#DCD9D1] pt-4">
          <button
            type="submit"
            disabled={savingCopy}
            className="btn-primary inline-flex items-center gap-1.5"
          >
            <FiSave size={14} />
            {savingCopy ? 'Saving…' : 'Save Copy'}
          </button>
        </div>
      </form>

      {/* Suggested Questions Editor */}
      <form onSubmit={handleSaveQuestions} className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-medium text-ink">Suggested Questions for Moana</h2>
            <p className="mt-1 text-xs text-muted">
              Visitors see 3 questions at a time and can click <strong>Shuffle</strong> to cycle through this list.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setQuestions(DEFAULT_MOANA_QUESTIONS)}
            className="btn-secondary text-xs"
          >
            Reset Defaults
          </button>
        </div>

        <div className="space-y-2.5">
          {questions.map((q, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span className="w-6 shrink-0 text-center font-mono text-xs text-muted">
                #{idx + 1}
              </span>
              <input
                type="text"
                className="input flex-1"
                placeholder="Enter a question visitors might ask Moana…"
                value={q}
                onChange={(e) =>
                  setQuestions(questions.map((item, i) => (i === idx ? e.target.value : item)))
                }
              />
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => moveQuestion(idx, -1)}
                className="rounded border border-[#DCD9D1] p-2 text-muted hover:border-[#22221F] disabled:opacity-30"
                aria-label="Move question up"
              >
                <FiArrowUp size={13} />
              </button>
              <button
                type="button"
                disabled={idx === questions.length - 1}
                onClick={() => moveQuestion(idx, 1)}
                className="rounded border border-[#DCD9D1] p-2 text-muted hover:border-[#22221F] disabled:opacity-30"
                aria-label="Move question down"
              >
                <FiArrowDown size={13} />
              </button>
              <button
                type="button"
                onClick={() => setQuestions(questions.filter((_, i) => i !== idx))}
                className="rounded border border-red-200 p-2 text-red-500 hover:bg-red-50"
                aria-label="Remove question"
              >
                <FiTrash2 size={13} />
              </button>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCD9D1] pt-4">
          <button
            type="button"
            onClick={() => setQuestions([...questions, ''])}
            className="btn-secondary inline-flex items-center gap-1.5 text-xs"
          >
            <FiPlus size={13} /> Add Question
          </button>

          <button
            type="submit"
            disabled={savingQuestions}
            className="btn-primary inline-flex items-center gap-1.5"
          >
            <FiSave size={14} />
            {savingQuestions ? 'Saving…' : 'Save Questions'}
          </button>
        </div>
      </form>
    </div>
  );
}
