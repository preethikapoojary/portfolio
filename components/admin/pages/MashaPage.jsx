'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  FiCheck,
  FiCopy,
  FiDatabase,
  FiEdit2,
  FiExternalLink,
  FiEye,
  FiEyeOff,
  FiMessageSquare,
  FiPlus,
  FiRotateCcw,
  FiSave,
  FiTrash2,
  FiX,
} from 'react-icons/fi';
import axiosClient from '@/lib/adminApi/axiosClient';
import { settingsApi } from '@/lib/adminApi/endpoints';
import Modal from '@/components/admin/ui/Modal';
import { useAdminToast } from '@/context/AdminToastContext';

const DEFAULT_MASHA_TAGLINE = 'Portfolio Copilot & Knowledge Navigator';
const DEFAULT_MASHA_SUBTITLE =
  "Ask anything about Preethika Poojary's projects, hackathons, internships, skills, research, or credentials.";
const DEFAULT_MASHA_INTRO =
  "Hi! I'm **Masha**, Preethika Poojary's portfolio AI assistant. Ask me anything about her projects, internships, hackathons, skills, certificates, or blog posts.";
const DEFAULT_MASHA_CLEAR =
  "Conversation cleared. Feel free to ask about Preethika's projects, experience, or tech stack!";

const QUESTION_CATEGORIES = [
  'Skills & Architecture',
  'Hackathons & Milestones',
  'Projects',
  'Certificates',
  'About & Education',
  'Blogs',
  'Testimonials',
  'Contact',
  'Custom',
];

const DEFAULT_QUESTION_ITEMS = [
  // Skills & Architecture
  {
    id: 'q-skill-1',
    category: 'Skills & Architecture',
    question: 'What are Preethika’s core AI/ML and full-stack skills?',
    active: true,
  },
  {
    id: 'q-skill-2',
    category: 'Skills & Architecture',
    question: 'What programming languages, frameworks, and databases does Preethika use?',
    active: true,
  },
  {
    id: 'q-skill-3',
    category: 'Skills & Architecture',
    question: 'What NLP and machine learning libraries has Preethika worked with?',
    active: true,
  },
  {
    id: 'q-skill-4',
    category: 'Skills & Architecture',
    question: 'How does Preethika use Next.js, Supabase, and Gemini AI in her projects?',
    active: true,
  },
  {
    id: 'q-masha-1',
    category: 'Skills & Architecture',
    question: 'What is Masha RAG?',
    active: true,
  },
  {
    id: 'q-masha-2',
    category: 'Skills & Architecture',
    question: 'Which Gemini and embedding models power Masha RAG?',
    active: true,
  },
  // Hackathons & Milestones
  {
    id: 'q-hack-1',
    category: 'Hackathons & Milestones',
    question: 'Tell me about Preethika’s experience at Smart India Hackathon (SIH) 2026.',
    active: true,
  },
  {
    id: 'q-hack-2',
    category: 'Hackathons & Milestones',
    question: 'What was Preethika’s role as Team Leader at Nexathon 2026?',
    active: true,
  },
  {
    id: 'q-hack-3',
    category: 'Hackathons & Milestones',
    question: 'Tell me about the 1st place win at The Startup Chase 2.0.',
    active: true,
  },
  {
    id: 'q-hack-4',
    category: 'Hackathons & Milestones',
    question: 'What did Preethika work on during her AI & Machine Learning internship?',
    active: true,
  },
  {
    id: 'q-hack-5',
    category: 'Hackathons & Milestones',
    question: 'Tell me about Preethika’s IEEE AIDE 2026 research presentation.',
    active: true,
  },
  // Projects
  {
    id: 'q-proj-1',
    category: 'Projects',
    question: 'What projects has Preethika built?',
    active: true,
  },
  {
    id: 'q-proj-2',
    category: 'Projects',
    question: 'Give me a summary of the YojanaSethu project and its tech stack.',
    active: true,
  },
  {
    id: 'q-proj-3',
    category: 'Projects',
    question: 'Tell me about the Fake News Detection using Machine Learning project.',
    active: true,
  },
  {
    id: 'q-proj-4',
    category: 'Projects',
    question: 'How does Preethika’s AI-Driven Phishing Email Detection project work?',
    active: true,
  },
  {
    id: 'q-proj-5',
    category: 'Projects',
    question: 'Give me a summary of the Blood Bank Management System (DBMS) project.',
    active: true,
  },
  {
    id: 'q-proj-6',
    category: 'Projects',
    question: 'Tell me about the Event Management System desktop application.',
    active: true,
  },
  {
    id: 'q-proj-7',
    category: 'Projects',
    question: 'Summarize Preethika’s AI Insights into Asia’s Development Landscape study.',
    active: true,
  },
  // Blogs
  {
    id: 'q-blog-1',
    category: 'Blogs',
    question: 'How many technical blog posts has Preethika written?',
    active: true,
  },
  {
    id: 'q-blog-2',
    category: 'Blogs',
    question: 'Give me a summary of Preethika’s blog "My Journey into Machine Learning".',
    active: true,
  },
  // Certificates
  {
    id: 'q-cert-1',
    category: 'Certificates',
    question: 'How many verified certificates does Preethika have?',
    active: true,
  },
  {
    id: 'q-cert-2',
    category: 'Certificates',
    question: 'What notable certifications and workshops has Preethika completed?',
    active: true,
  },
  // Testimonials
  {
    id: 'q-test-1',
    category: 'Testimonials',
    question: 'What did Pranav R say about Preethika?',
    active: true,
  },
  {
    id: 'q-test-2',
    category: 'Testimonials',
    question: 'What did Prajwala Vasudev Gouda say about Preethika?',
    active: true,
  },
  // About & Education
  {
    id: 'q-about-1',
    category: 'About & Education',
    question: 'Where does Preethika study and what is her CGPA?',
    active: true,
  },
  {
    id: 'q-about-2',
    category: 'About & Education',
    question: 'Who is Preethika Poojary and what are her career goals?',
    active: true,
  },
  // Contact
  {
    id: 'q-contact-1',
    category: 'Contact',
    question: 'How can I contact Preethika?',
    active: true,
  },
  {
    id: 'q-contact-2',
    category: 'Contact',
    question: 'Where can I find Preethika’s LinkedIn, GitHub, and resume?',
    active: true,
  },
];

const WEBHOOK_TABLES = [
  'about',
  'site_settings',
  'projects',
  'experience',
  'certificates',
  'blog_posts',
  'testimonials',
];

function renderBoldPreview(text) {
  const parts = String(text || '').split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={i} className="font-semibold text-[#22221F]">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

function normalizeQuestionItems(seo) {
  if (Array.isArray(seo?.mashaQuestionItems) && seo.mashaQuestionItems.length > 0) {
    return seo.mashaQuestionItems.map((item, idx) => ({
      id: item?.id || `q-${idx}-${Date.now()}`,
      category: item?.category || 'Custom',
      question: String(item?.question || '').trim(),
      active: item?.active !== false,
      isArchived: Boolean(item?.isArchived),
      archivedAt: item?.archivedAt || null,
    }));
  }
  if (Array.isArray(seo?.mashaQuestions) && seo.mashaQuestions.length > 0) {
    return seo.mashaQuestions
      .map((q) => String(q || '').trim())
      .filter(Boolean)
      .map((question, idx) => ({
        id: `q-${idx}`,
        category: 'Custom',
        question,
        active: true,
      }));
  }
  return DEFAULT_QUESTION_ITEMS;
}

export default function MashaPage() {
  const [ragStatus, setRagStatus] = useState({
    count: 0,
    breakdown: {},
    lastSyncedAt: null,
  });
  const [syncing, setSyncing] = useState(false);
  const [settings, setSettings] = useState(null);
  const [intro, setIntro] = useState(DEFAULT_MASHA_INTRO);
  const [introSavedAt, setIntroSavedAt] = useState(null);
  const [savingIntro, setSavingIntro] = useState(false);

  const [copy, setCopy] = useState({
    mashaTagline: DEFAULT_MASHA_TAGLINE,
    mashaSubtitle: DEFAULT_MASHA_SUBTITLE,
    mashaClearText: DEFAULT_MASHA_CLEAR,
  });
  const [savingCopy, setSavingCopy] = useState(false);

  const [items, setItems] = useState(DEFAULT_QUESTION_ITEMS);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [newQuestion, setNewQuestion] = useState('');
  const [newCategory, setNewCategory] = useState('Custom');
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState('');
  const [editingCategory, setEditingCategory] = useState('Custom');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const toast = useAdminToast();

  const loadStatus = () =>
    axiosClient
      .get('/admin/rag/sync')
      .then((res) =>
        setRagStatus(
          res.data?.data || { count: 0, breakdown: {}, lastSyncedAt: null }
        )
      )
      .catch(() => {});

  useEffect(() => {
    loadStatus();
    settingsApi.get().then((res) => {
      const s = res.data;
      setSettings(s);
      const seo = s?.seo || {};
      setIntro(seo.mashaIntro || DEFAULT_MASHA_INTRO);
      setIntroSavedAt(seo.mashaIntroSavedAt || null);
      setCopy({
        mashaTagline: seo.mashaTagline || DEFAULT_MASHA_TAGLINE,
        mashaSubtitle: seo.mashaSubtitle || DEFAULT_MASHA_SUBTITLE,
        mashaClearText: seo.mashaClearText || DEFAULT_MASHA_CLEAR,
      });
      setItems(normalizeQuestionItems(seo));
    });
  }, []);

  const persistSeo = async (seoPatch, successMsg) => {
    if (!settings) return null;
    const payload = {
      ...settings,
      seo: {
        ...(settings.seo || {}),
        ...seoPatch,
      },
    };
    const res = await settingsApi.update(payload);
    setSettings(res.data);
    if (successMsg) toast.success(successMsg);
    return res.data;
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      const res = await axiosClient.post('/admin/rag/sync');
      const data = res.data?.data;
      await loadStatus();
      toast.success(
        `Masha synced (${data?.count ?? 0} chunks · ${
          data?.provider === 'gemini' ? 'Gemini' : 'Local fallback'
        })`
      );
    } catch (err) {
      toast.error(
        err?.response?.data?.message || 'Failed to sync Masha knowledge base.'
      );
    } finally {
      setSyncing(false);
    }
  };

  const handleSaveIntro = async () => {
    setSavingIntro(true);
    try {
      const savedAt = new Date().toISOString();
      await persistSeo(
        {
          mashaIntro: intro.trim() || DEFAULT_MASHA_INTRO,
          mashaIntroSavedAt: savedAt,
        },
        'Welcome intro saved'
      );
      setIntroSavedAt(savedAt);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save intro.');
    } finally {
      setSavingIntro(false);
    }
  };

  const handleSaveItems = async (nextItems, msg) => {
    const activePlain = nextItems
      .filter((it) => !it.isArchived && it.active && it.question.trim())
      .map((it) => it.question.trim());
    setItems(nextItems);
    try {
      await persistSeo(
        {
          mashaQuestionItems: nextItems,
          mashaQuestions: activePlain,
        },
        msg
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update questions.');
    }
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    const q = newQuestion.trim();
    if (!q) return;
    const next = [
      ...items,
      {
        id: `q-${Date.now()}`,
        category: newCategory || 'Custom',
        question: q,
        active: true,
      },
    ];
    setNewQuestion('');
    await handleSaveItems(next, 'Question added');
  };

  const handleToggleActive = async (id) => {
    const next = items.map((it) =>
      it.id === id ? { ...it, active: !it.active } : it
    );
    await handleSaveItems(next, 'Question visibility updated');
  };

  const handleDeleteQuestion = (id) => {
    const target = items.find((it) => it.id === id);
    if (target) setDeleteTarget(target);
  };

  const confirmDeleteQuestion = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const next = items.map((it) =>
        it.id === deleteTarget.id
          ? { ...it, isArchived: true, archivedAt: new Date().toISOString() }
          : it
      );
      await handleSaveItems(next, 'Question moved to Trash');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleStartEdit = (item) => {
    setEditingId(item.id);
    setEditingText(item.question);
    setEditingCategory(item.category);
  };

  const handleSaveEdit = async (id) => {
    const q = editingText.trim();
    if (!q) return;
    const next = items.map((it) =>
      it.id === id ? { ...it, question: q, category: editingCategory } : it
    );
    setEditingId(null);
    await handleSaveItems(next, 'Question updated');
  };

  const handleRestoreDefaults = async () => {
    setIntro(DEFAULT_MASHA_INTRO);
    setCopy({
      mashaTagline: DEFAULT_MASHA_TAGLINE,
      mashaSubtitle: DEFAULT_MASHA_SUBTITLE,
      mashaClearText: DEFAULT_MASHA_CLEAR,
    });
    const savedAt = new Date().toISOString();
    setIntroSavedAt(savedAt);
    await handleSaveItems(DEFAULT_QUESTION_ITEMS, 'Restored default Masha setup');
    await persistSeo({
      mashaIntro: DEFAULT_MASHA_INTRO,
      mashaIntroSavedAt: savedAt,
      mashaTagline: DEFAULT_MASHA_TAGLINE,
      mashaSubtitle: DEFAULT_MASHA_SUBTITLE,
      mashaClearText: DEFAULT_MASHA_CLEAR,
    });
  };

  const handleSaveCopy = async (e) => {
    e.preventDefault();
    setSavingCopy(true);
    try {
      await persistSeo(
        {
          mashaTagline: copy.mashaTagline.trim() || DEFAULT_MASHA_TAGLINE,
          mashaSubtitle: copy.mashaSubtitle.trim() || DEFAULT_MASHA_SUBTITLE,
          mashaClearText: copy.mashaClearText.trim() || DEFAULT_MASHA_CLEAR,
        },
        'Masha copy saved'
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save Masha copy.');
    } finally {
      setSavingCopy(false);
    }
  };

  const visibleItems = useMemo(
    () => items.filter((it) => !it.isArchived),
    [items]
  );

  const activeCount = useMemo(
    () => visibleItems.filter((it) => it.active).length,
    [visibleItems]
  );

  const filteredItems = useMemo(
    () =>
      categoryFilter === 'All'
        ? visibleItems
        : visibleItems.filter((it) => it.category === categoryFilter),
    [visibleItems, categoryFilter]
  );

  const breakdownEntries = Object.entries(ragStatus.breakdown || {}).sort(
    (a, b) => b[1] - a[1]
  );

  const webhookUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/rag/webhook`
      : 'https://preethika-poojary.vercel.app/api/rag/webhook';

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 font-display text-2xl font-medium text-[#22221F] sm:text-3xl">
            <span aria-hidden="true">✨</span>
            <span>Masha AI Copilot</span>
          </h1>
          <p className="mt-1 text-sm text-[#89877F]">
            Customize Masha&apos;s welcome intro, manage suggested starter questions, and monitor knowledge chunks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/masha"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary inline-flex items-center gap-1.5 text-xs"
          >
            <FiExternalLink size={13} />
            Open /masha
          </Link>
          <button
            type="button"
            onClick={handleSyncNow}
            disabled={syncing}
            className="btn-primary inline-flex items-center gap-2 text-xs disabled:opacity-60"
          >
            <FiDatabase size={13} className={syncing ? 'animate-pulse' : ''} />
            {syncing ? 'Syncing…' : 'Sync Masha'}
          </button>
        </div>
      </div>

      {/* Top 2-Column Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Welcome Intro Message */}
        <section className="card flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[#22221F]">
                  Welcome Intro Message
                </h2>
                <p className="mt-0.5 text-xs text-[#89877F]">
                  First message visitors see when opening Masha. Supports{' '}
                  <code className="rounded bg-[#E9E5DC]/70 px-1 py-0.5 text-[11px]">
                    **bold**
                  </code>
                  .
                </p>
              </div>
              {introSavedAt && (
                <span className="text-[11px] font-medium text-[#89877F]">
                  Saved {new Date(introSavedAt).toLocaleDateString()}
                </span>
              )}
            </div>

            <textarea
              rows={4}
              value={intro}
              onChange={(e) => setIntro(e.target.value)}
              className="input w-full resize-y text-sm leading-relaxed"
              placeholder="Write Masha's welcome greeting…"
            />

            <div className="border border-[#DCD9D1] bg-[#E9E5DC]/30 p-3.5">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#89877F]">
                Live Visitor Preview
              </p>
              <p className="text-sm leading-relaxed text-[#22221F]/90">
                {renderBoldPreview(intro)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCD9D1] pt-3">
            <button
              type="button"
              onClick={() => setIntro(DEFAULT_MASHA_INTRO)}
              className="btn-secondary inline-flex items-center gap-1.5 text-xs"
            >
              <FiRotateCcw size={13} /> Reset Intro
            </button>
            <button
              type="button"
              onClick={handleSaveIntro}
              disabled={savingIntro}
              className="btn-primary inline-flex items-center gap-1.5 text-xs"
            >
              <FiSave size={13} /> {savingIntro ? 'Saving…' : 'Save Intro'}
            </button>
          </div>
        </section>

        {/* Knowledge Base Status */}
        <section className="card flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#22221F]">
                Knowledge Base Status
              </h2>
              <p className="mt-0.5 text-xs text-[#89877F]">
                Live vector chunks indexed in Supabase{' '}
                <code className="rounded bg-[#E9E5DC]/70 px-1 py-0.5 text-[11px]">
                  rag_documents
                </code>
                .
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="border border-[#DCD9D1] bg-[#E9E5DC]/25 p-4">
                <p className="text-xs text-[#89877F]">Indexed Chunks</p>
                <p className="mt-1.5 font-display text-3xl font-semibold text-[#22221F]">
                  {ragStatus.count}
                </p>
              </div>
              <div className="border border-[#DCD9D1] bg-[#E9E5DC]/25 p-4">
                <p className="text-xs text-[#89877F]">Active Prompts</p>
                <p className="mt-1.5 font-display text-3xl font-semibold text-[#22221F]">
                  {activeCount} / {visibleItems.length}
                </p>
              </div>
            </div>

            {breakdownEntries.length > 0 ? (
              <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#22221F]/80">
                {breakdownEntries.map(([tbl, count]) => (
                  <span key={tbl} className="capitalize">
                    <span className="font-medium text-[#22221F]">
                      {tbl.replace(/_/g, ' ')}:
                    </span>{' '}
                    {count}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#89877F]">
                No chunks indexed yet. Click <strong>Sync Masha</strong> to vectorize your portfolio.
              </p>
            )}

            {ragStatus.lastSyncedAt && (
              <p className="text-[11px] text-[#89877F]">
                Last synced: {new Date(ragStatus.lastSyncedAt).toLocaleString()}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCD9D1] pt-3">
            <span className="text-xs text-[#89877F]">Need a clean slate?</span>
            <button
              type="button"
              onClick={handleRestoreDefaults}
              className="btn-secondary inline-flex items-center gap-1.5 text-xs"
            >
              <FiRotateCcw size={13} /> Restore All Defaults
            </button>
          </div>
        </section>
      </div>

      {/* Suggested Starter Questions */}
      <section className="card space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-[#22221F]">
              <FiMessageSquare size={16} />
              <span>Suggested Starter Questions ({visibleItems.length})</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#89877F]">
              Masha randomly picks 4 active questions for visitors and shuffles from this pool.
            </p>
          </div>

          <div className="w-full shrink-0 sm:w-52">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full border border-[#DCD9D1] bg-[#F6F4EF] px-3 py-2 text-xs text-[#22221F] outline-none focus:border-[#22221F]"
            >
              <option value="All">All Categories ({visibleItems.length})</option>
              {QUESTION_CATEGORIES.map((cat) => {
                const count = visibleItems.filter((it) => it.category === cat).length;
                if (count === 0) return null;
                return (
                  <option key={cat} value={cat}>
                    {cat} ({count})
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Add New Question Form */}
        <form
          onSubmit={handleAddQuestion}
          className="flex flex-col gap-2.5 border border-[#DCD9D1] bg-[#E9E5DC]/25 p-3 sm:flex-row sm:items-center"
        >
          <input
            type="text"
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
            placeholder="Add a new question visitors can ask Masha (e.g. 'Tell me about YojanaSethu')…"
            className="min-w-0 flex-1 border border-[#DCD9D1] bg-[#F6F4EF] px-3.5 py-2 text-sm text-[#22221F] outline-none focus:border-[#22221F]"
          />
          <div className="w-full shrink-0 sm:w-48">
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="w-full border border-[#DCD9D1] bg-[#F6F4EF] px-3 py-2 text-xs text-[#22221F] outline-none focus:border-[#22221F]"
            >
              {QUESTION_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={!newQuestion.trim()}
            className="btn-primary inline-flex shrink-0 items-center justify-center gap-1.5 text-xs disabled:opacity-50"
          >
            <FiPlus size={14} /> Add Question
          </button>
        </form>

        {/* Questions List */}
        <div className="space-y-2">
          {filteredItems.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <div
                key={item.id}
                className={`flex flex-col gap-2.5 border border-[#DCD9D1] bg-[#F6F4EF]/60 px-3.5 py-2.5 transition-opacity sm:flex-row sm:items-center sm:justify-between ${
                  item.active ? '' : 'opacity-50'
                }`}
              >
                {isEditing ? (
                  <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="w-full shrink-0 sm:w-48">
                      <select
                        value={editingCategory}
                        onChange={(e) => setEditingCategory(e.target.value)}
                        className="w-full border border-[#DCD9D1] bg-[#F6F4EF] px-3 py-2 text-xs text-[#22221F] outline-none focus:border-[#22221F]"
                      >
                        {QUESTION_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      type="text"
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      className="min-w-0 flex-1 border border-[#DCD9D1] bg-[#F6F4EF] px-3 py-2 text-sm text-[#22221F] outline-none focus:border-[#22221F]"
                      autoFocus
                    />
                  </div>
                ) : (
                  <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                    <span className="w-fit shrink-0 text-[11px] font-medium text-[#89877F]">
                      {item.category}
                    </span>
                    <span className="truncate text-sm font-medium text-[#22221F] sm:whitespace-normal">
                      {item.question}
                    </span>
                  </div>
                )}

                <div className="flex shrink-0 items-center justify-end gap-1.5">
                  {isEditing ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(item.id)}
                        className="border border-[#22221F] bg-[#22221F] p-2 text-[#F6F4EF]"
                        title="Save changes"
                      >
                        <FiCheck size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="border border-[#DCD9D1] p-2 text-[#89877F] hover:text-[#22221F]"
                        title="Cancel"
                      >
                        <FiX size={13} />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(item.id)}
                        className="border border-[#DCD9D1] p-2 text-[#89877F] transition-colors hover:border-[#22221F] hover:text-[#22221F]"
                        title={item.active ? 'Disable question' : 'Enable question'}
                        aria-label={item.active ? 'Disable question' : 'Enable question'}
                      >
                        {item.active ? <FiEye size={13} /> : <FiEyeOff size={13} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartEdit(item)}
                        className="border border-[#DCD9D1] p-2 text-[#89877F] transition-colors hover:border-[#22221F] hover:text-[#22221F]"
                        title="Edit question"
                        aria-label="Edit question"
                      >
                        <FiEdit2 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(item.id)}
                        className="border border-red-200 p-2 text-red-500 transition-colors hover:bg-red-50"
                        title="Delete question"
                        aria-label="Delete question"
                      >
                        <FiTrash2 size={13} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}

          {filteredItems.length === 0 && (
            <p className="py-6 text-center text-xs text-[#89877F]">
              No questions in this category yet.
            </p>
          )}
        </div>
      </section>

      {/* Secondary: Copy Labels & Webhook */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form onSubmit={handleSaveCopy} className="card space-y-3">
          <h2 className="text-sm font-semibold text-[#22221F]">
            Additional Copy &amp; Labels
          </h2>
          <div>
            <label className="mb-1 block text-xs text-[#89877F]">
              Modal Tagline
            </label>
            <input
              type="text"
              className="input w-full text-sm"
              value={copy.mashaTagline}
              onChange={(e) => setCopy({ ...copy, mashaTagline: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#89877F]">
              Full-Screen Subtitle (/masha)
            </label>
            <input
              type="text"
              className="input w-full text-sm"
              value={copy.mashaSubtitle}
              onChange={(e) => setCopy({ ...copy, mashaSubtitle: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#89877F]">
              Conversation Cleared Message
            </label>
            <input
              type="text"
              className="input w-full text-sm"
              value={copy.mashaClearText}
              onChange={(e) => setCopy({ ...copy, mashaClearText: e.target.value })}
            />
          </div>
          <div className="flex justify-end border-t border-[#DCD9D1] pt-3">
            <button
              type="submit"
              disabled={savingCopy}
              className="btn-primary inline-flex items-center gap-1.5 text-xs"
            >
              <FiSave size={13} /> {savingCopy ? 'Saving…' : 'Save Copy'}
            </button>
          </div>
        </form>

        <section className="card space-y-3">
          <h2 className="text-sm font-semibold text-[#22221F]">
            Supabase Auto-Sync Webhook
          </h2>
          <p className="text-xs text-[#89877F]">
            Point INSERT/UPDATE/DELETE webhooks or triggers for{' '}
            <span className="font-mono text-[11px]">
              {WEBHOOK_TABLES.join(', ')}
            </span>{' '}
            to this POST endpoint:
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="text"
              readOnly
              value={webhookUrl}
              className="input min-w-0 flex-1 font-mono text-xs"
            />
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(webhookUrl);
                toast.success('Webhook URL copied');
              }}
              className="btn-secondary inline-flex shrink-0 items-center justify-center gap-1.5 text-xs"
            >
              <FiCopy size={13} /> Copy
            </button>
          </div>
        </section>
      </div>
      {deleteTarget && (
        <Modal
          title="Move Question to Trash?"
          onClose={() => {
            if (!deleting) setDeleteTarget(null);
          }}
        >
          <div className="space-y-4">
            <p className="text-sm text-[#22221F]">
              Are you sure you want to move{' '}
              <strong>&ldquo;{deleteTarget.question}&rdquo;</strong> to Trash?
            </p>
            <p className="text-xs text-muted">
              It will stop appearing in Masha&apos;s suggestions. You can restore it anytime from <strong>Trash</strong>, or permanently delete it there by entering your admin password.
            </p>
            <div className="flex justify-end gap-3 border-t border-[#DCD9D1] pt-4">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDeleteQuestion}
                className="bg-red-600 px-4 py-2 text-xs font-medium uppercase tracking-[0.1em] text-white transition-colors hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? 'Moving…' : 'Move to Trash'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
