'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { FiSend, FiShuffle, FiX } from 'react-icons/fi';
import { useSettings } from '@/context/SettingsContext';

const DEFAULT_MASHA_QUESTIONS = [
  'What projects has Preethika built?',
  'Tell me about her SIH 2026 & Nexathon experience',
  'What happened at The Startup Chase 2.0?',
  'What are her core technical skills?',
  'Tell me about her IEEE AIDE 2026 research study',
  'How can I contact Preethika?',
];

export default function PortfolioAssistant() {
  const { settings } = useSettings();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: "Hi! I'm Masha ✨ Ask me anything about Preethika's projects, internships, hackathons, skills, or certificates.",
      sources: [],
    },
  ]);

  const questionPool = useMemo(() => {
    const custom = settings?.seo?.mashaQuestions;
    if (Array.isArray(custom) && custom.filter((q) => String(q || '').trim()).length > 0) {
      return custom.map((q) => String(q).trim()).filter(Boolean);
    }
    return DEFAULT_MASHA_QUESTIONS;
  }, [settings?.seo?.mashaQuestions]);

  const visibleSuggestions = useMemo(() => {
    if (questionPool.length <= 3) return questionPool;
    const rotated = [...questionPool];
    const shift = (shuffleSeed * 2) % rotated.length;
    return [...rotated.slice(shift), ...rotated.slice(0, shift)].slice(0, 3);
  }, [questionPool, shuffleSeed]);

  useEffect(() => {
    setShuffleSeed(0);
  }, [questionPool.length]);

  const sendQuestion = async (rawText) => {
    const question = String(rawText || input).trim();
    if (!question || loading) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: question, sources: [] }]);
    setLoading(true);

    try {
      const res = await fetch('/api/rag/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            text: json?.message || 'Unable to answer right now. Please try again.',
            sources: [],
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            text: json.data?.answer || 'No answer available.',
            sources: Array.isArray(json.data?.sources) ? json.data.sources.slice(0, 2) : [],
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Network error. Please try again.', sources: [] },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open ? (
        <div className="flex h-[29rem] w-[calc(100vw-2.5rem)] max-w-sm flex-col border border-[#DCD9D1] bg-[#F6F4EF] shadow-xl">
          <div className="flex items-center justify-between border-b border-[#DCD9D1] bg-[#E9E5DC]/50 px-4 py-3">
            <div>
              <p className="font-display text-lg font-medium text-[#22221F]">
                ✨ Masha
              </p>
              <p className="text-[10px] uppercase tracking-[0.14em] text-[#89877F]">
                Preethika&apos;s Portfolio Assistant
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 text-[#89877F] transition-colors hover:text-[#22221F]"
              aria-label="Close Masha assistant"
            >
              <FiX size={16} />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] whitespace-pre-line border px-3 py-2 leading-relaxed ${
                    m.role === 'user'
                      ? 'border-[#22221F] bg-[#22221F] text-[#F6F4EF]'
                      : 'border-[#DCD9D1] bg-[#E9E5DC]/35 text-[#22221F]'
                  }`}
                >
                  {m.text}
                </div>
                {m.sources?.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {m.sources.slice(0, 2).map((s) => (
                      <Link
                        key={s.url}
                        href={s.url}
                        onClick={() => setOpen(false)}
                        className="border border-[#DCD9D1] bg-[#F6F4EF] px-2 py-0.5 text-[10px] text-[#85806D] underline underline-offset-2 hover:border-[#22221F] hover:text-[#22221F]"
                      >
                        {s.title}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {visibleSuggestions.length > 0 && (
              <div className="space-y-2 border-t border-[#DCD9D1]/70 pt-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#89877F]">
                    Suggested Questions
                  </span>
                  {questionPool.length > 3 && (
                    <button
                      type="button"
                      onClick={() => setShuffleSeed((s) => s + 1)}
                      className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.1em] text-[#85806D] transition-colors hover:text-[#22221F]"
                      title="Shuffle questions"
                    >
                      <FiShuffle size={11} /> Shuffle
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {visibleSuggestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendQuestion(q)}
                      disabled={loading}
                      className="border border-[#DCD9D1] bg-[#F6F4EF] px-2.5 py-1 text-left text-[11px] text-[#89877F] transition-colors hover:border-[#22221F] hover:text-[#22221F] disabled:opacity-50"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {loading && (
              <p className="text-[11px] italic text-[#89877F]">Masha is searching…</p>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion();
            }}
            className="flex items-center gap-2 border-t border-[#DCD9D1] bg-[#F6F4EF] p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Masha about Preethika…"
              className="flex-1 border border-[#DCD9D1] bg-[#F6F4EF] px-3 py-2 text-xs text-[#22221F] outline-none focus:border-[#22221F]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center justify-center border border-[#22221F] bg-[#22221F] p-2 text-[#F6F4EF] transition-colors hover:bg-[#85806D] disabled:opacity-50"
              aria-label="Send question to Masha"
            >
              <FiSend size={13} />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 border border-[#22221F] bg-[#22221F] px-4 py-2.5 text-xs font-medium uppercase tracking-[0.12em] text-[#F6F4EF] shadow-lg transition-colors hover:border-[#85806D] hover:bg-[#85806D]"
          aria-label="Ask Masha AI Assistant"
        >
          <span aria-hidden="true">✨</span>
          Ask Masha
        </button>
      )}
    </div>
  );
}
