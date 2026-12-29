'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  FiArrowUp,
  FiBookOpen,
  FiChevronDown,
  FiExternalLink,
  FiLoader,
  FiRotateCcw,
} from 'react-icons/fi';
import { useSettings } from '@/context/SettingsContext';

const DEFAULT_MASHA_QUESTIONS = [
  'What projects has Preethika built?',
  'Give me a summary of the YojanaSethu project and its tech stack.',
  'Give me a summary of the Blood Bank Management System (DBMS) project.',
  'Tell me about the Fake News Detection using Machine Learning project.',
  'How does Preethika’s AI-Driven Phishing Email Detection project work?',
  'Tell me about the Event Management System desktop application.',
  'Summarize Preethika’s AI Insights into Asia’s Development Landscape study.',
  'What are Preethika’s core AI/ML and full-stack skills?',
  'Tell me about Preethika’s experience at Smart India Hackathon (SIH) 2026.',
  'What was Preethika’s role as Team Leader at Nexathon 2026?',
  'Tell me about the 1st place win at The Startup Chase 2.0.',
  'What did Preethika work on during her AI & Machine Learning internship?',
  'How many technical blog posts has Preethika written?',
  'Give me a summary of Preethika’s blog "My Journey into Machine Learning".',
  'How many verified certificates does Preethika have?',
  'What did Pranav R say about Preethika?',
  'What did Prajwala Vasudev Gouda say about Preethika?',
  'Where does Preethika study and what is her CGPA?',
  'How can I contact Preethika?',
  'What is Masha RAG?',
  'Which Gemini and embedding models power Masha RAG?',
];

const WELCOME_TEXT =
  "Hi! I'm **Masha**, Preethika Poojary's portfolio AI assistant. Ask me anything about her projects, internships, hackathons, skills, certificates, or blog posts.";

function pickQuestions(pool, exclude = []) {
  const list = Array.isArray(pool) && pool.length > 0 ? pool : DEFAULT_MASHA_QUESTIONS;
  if (list.length <= 4) return list;
  const excludeSet = new Set(exclude);
  const fresh = list.filter((q) => !excludeSet.has(q));
  const source = fresh.length >= 4 ? fresh : list;
  return [...source].sort(() => Math.random() - 0.5).slice(0, 4);
}

export default function MashaChatBox({ isFullScreen = false }) {
  const { settings } = useSettings();
  const introText = settings?.seo?.mashaIntro || WELCOME_TEXT;
  const clearText =
    settings?.seo?.mashaClearText ||
    "Conversation cleared. Feel free to ask about Preethika's projects, experience, or tech stack!";

  const questionPool = useMemo(() => {
    const custom = settings?.seo?.mashaQuestions;
    if (Array.isArray(custom) && custom.length > 0) {
      return custom.map((q) => String(q).trim()).filter(Boolean);
    }
    return DEFAULT_MASHA_QUESTIONS;
  }, [settings]);

  const [messages, setMessages] = useState([
    { id: 'welcome', role: 'assistant', content: introText, sources: [] },
  ]);

  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) => (m.id === 'welcome' ? { ...m, content: introText } : m))
    );
  }, [introText]);
  const [starterQuestions, setStarterQuestions] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(false);
  const [expandedSources, setExpandedSources] = useState({});
  const messagesAreaRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    setStarterQuestions(pickQuestions(questionPool));
  }, [questionPool]);

  useEffect(() => {
    if (messagesAreaRef.current) {
      messagesAreaRef.current.scrollTo({
        top: messagesAreaRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, loading]);

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  const handleShuffle = () => {
    setStarterQuestions((prev) => pickQuestions(questionPool, prev));
  };

  const toggleSources = (msgId) => {
    setExpandedSources((prev) => ({
      ...prev,
      [msgId]: !prev[msgId],
    }));
  };

  const handleSend = async (userText) => {
    const text = String(userText || '').trim();
    if (!text || loading || cooldown) return;

    setInput('');
    const userMsgId = `${Date.now()}-u`;
    const assistantId = `${Date.now() + 1}-a`;

    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: 'user', content: text },
      { id: assistantId, role: 'assistant', content: '', sources: [] },
    ]);
    setLoading(true);

    const historyPayload = [
      ...messages.filter((m) => m.id !== 'welcome' && m.content),
      { role: 'user', content: text },
    ]
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    try {
      const res = await fetch('/api/rag/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: text, messages: historyPayload }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Failed to get a response from Masha.');
      }

      const answer = json.data?.answer || 'No answer found.';
      const sources = Array.isArray(json.data?.sources) ? json.data.sources.slice(0, 2) : [];

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId ? { ...m, content: answer, sources } : m
        )
      );
    } catch (err) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: err?.message || 'Temporary error. Please try again.',
                sources: [],
              }
            : m
        )
      );
    } finally {
      setLoading(false);
      setCooldown(true);
      setTimeout(() => {
        setCooldown(false);
        inputRef.current?.focus({ preventScroll: true });
      }, 900);
    }
  };

  const handleClear = () => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: clearText,
        sources: [],
      },
    ]);
    setExpandedSources({});
    setStarterQuestions((prev) => pickQuestions(questionPool, prev));
  };

  const renderContent = (content) => {
    const parts = String(content || '').split(/(\*\*.*?\*\*|\[.*?\]\(.*?\))/g);
    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={index}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('[') && part.includes('](') && part.endsWith(')')) {
        const match = part.match(/\[(.*?)\]\((.*?)\)/);
        if (match) {
          const [, linkText, linkUrl] = match;
          const isExternal = linkUrl.startsWith('http');
          return (
            <Link
              key={index}
              href={linkUrl}
              target={isExternal ? '_blank' : undefined}
              rel={isExternal ? 'noopener noreferrer' : undefined}
              className="masha-inline-link"
            >
              {linkText}
              <FiExternalLink size={11} style={{ display: 'inline', marginLeft: '3px' }} />
            </Link>
          );
        }
      }
      return part;
    });
  };

  return (
    <div className={`masha-container ${isFullScreen ? 'is-fullscreen' : ''}`}>
      <div ref={messagesAreaRef} className="masha-messages-area">
        {messages.map((m) => (
          <div key={m.id} className={`masha-message-row ${m.role}`}>
            <div className={`masha-bubble ${m.role}`}>
              {m.role === 'assistant' && (
                <div className="masha-avatar-tag">
                  <span>✨</span>
                  <span>Masha</span>
                </div>
              )}

              <div className="masha-text-content">
                {m.content ? (
                  m.content.split('\n\n').map((para, i, arr) => (
                    <p
                      key={i}
                      style={{ marginBottom: i === arr.length - 1 ? 0 : '0.75rem' }}
                    >
                      {renderContent(para)}
                    </p>
                  ))
                ) : (
                  <span className="masha-typing-cursor">
                    <FiLoader size={14} className="animate-spin" />
                    Retrieving context...
                  </span>
                )}
              </div>

              {m.sources && m.sources.length > 0 && (
                <div className="masha-sources-wrapper">
                  <button
                    type="button"
                    onClick={() => toggleSources(m.id)}
                    className={`masha-view-sources-btn ${expandedSources[m.id] ? 'is-active' : ''}`}
                    aria-expanded={!!expandedSources[m.id]}
                  >
                    <FiBookOpen size={12} />
                    <span>{expandedSources[m.id] ? 'Hide Sources' : 'View Sources'}</span>
                    <span className="masha-sources-count">{m.sources.length}</span>
                    <FiChevronDown
                      size={12}
                      className={`masha-sources-chevron ${expandedSources[m.id] ? 'is-open' : ''}`}
                    />
                  </button>

                  {expandedSources[m.id] && (
                    <div className="masha-sources-list">
                      {m.sources.map((s, idx) => (
                        <Link
                          key={idx}
                          href={s.url}
                          className="masha-source-pill"
                          title={s.title}
                        >
                          <span>{s.title}</span>
                          {typeof s.similarity === 'number' && (
                            <span className="masha-source-badge">{s.similarity}%</span>
                          )}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {messages.length <= 2 && starterQuestions.length > 0 && (
        <div className="masha-starter-container">
          <div className="masha-starter-header">
            <span className="masha-starter-title">Suggested Inquiries</span>
            <button
              type="button"
              onClick={handleShuffle}
              className="masha-shuffle-btn"
              title="Shuffle new suggestions"
              disabled={loading || cooldown}
            >
              <span>✨</span>
              <span>Shuffle suggestions</span>
            </button>
          </div>
          <div className="masha-starter-chips">
            {starterQuestions.map((prompt, idx) => (
              <button
                key={idx}
                type="button"
                className="masha-chip"
                onClick={() => handleSend(prompt)}
                disabled={loading || cooldown}
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend(input);
        }}
        className="masha-input-bar"
      >
        <button
          type="button"
          onClick={handleClear}
          className="masha-icon-btn"
          title="Reset conversation"
          disabled={loading || messages.length <= 1}
        >
          <FiRotateCcw size={15} />
        </button>

        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={cooldown ? 'Please wait a moment...' : 'Ask Masha anything...'}
          disabled={loading || cooldown}
          maxLength={400}
          className="masha-input-field"
        />

        <button
          type="submit"
          disabled={!input.trim() || loading || cooldown}
          className="masha-submit-btn"
          aria-label="Send query"
        >
          {loading ? <FiLoader size={16} className="animate-spin" /> : <FiArrowUp size={16} />}
        </button>
      </form>
    </div>
  );
}
