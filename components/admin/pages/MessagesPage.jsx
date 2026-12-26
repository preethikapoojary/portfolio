'use client';
import { useEffect, useState } from 'react';
import {
  FiCheck,
  FiCheckCircle,
  FiCopy,
  FiExternalLink,
  FiMail,
  FiSend,
  FiTrash2,
} from 'react-icons/fi';
import { messagesApi } from '@/lib/adminApi/endpoints';
import AdminDrawer from '@/components/admin/ui/AdminDrawer';
import IconTooltip from '@/components/admin/ui/IconTooltip';
import { buildMailtoHref } from '@/utils/socialLinks';

function buildPurposeReply(msg) {
  const firstName = String(msg?.name || 'there').trim().split(/\s+/)[0] || 'there';
  const orgSuffix = msg?.company ? ` at ${msg.company}` : '';
  const purpose = String(msg?.purpose || '').trim();

  switch (purpose) {
    case 'Internship Opportunity':
      return {
        subject: 'Re: Internship Opportunity — Preethika Poojary',
        body: `Hi ${firstName},\n\nThank you for reaching out regarding the internship opportunity${orgSuffix}. I really appreciate your consideration and would love to discuss how my skills and projects could contribute to your team.\n\nPlease let me know a convenient time to connect.\n\nBest regards,\nPreethika Poojary`,
      };
    case 'Collaboration':
      return {
        subject: 'Re: Collaboration Inquiry — Preethika Poojary',
        body: `Hi ${firstName},\n\nThank you for getting in touch about collaborating${orgSuffix}! I'd love to learn more about what you have in mind and explore how we can work together.\n\nLet me know when you're available to chat.\n\nBest regards,\nPreethika Poojary`,
      };
    case 'Project Discussion':
      return {
        subject: 'Re: Project Discussion — Preethika Poojary',
        body: `Hi ${firstName},\n\nThanks for reaching out about a project discussion${orgSuffix}! I'd be glad to hear more about the goals, scope, and ideas you'd like to explore.\n\nWhen would be a good time to connect?\n\nBest regards,\nPreethika Poojary`,
      };
    case 'Networking':
      return {
        subject: 'Re: Great Connecting with You — Preethika Poojary',
        body: `Hi ${firstName},\n\nThank you for reaching out and connecting${orgSuffix}! I always enjoy meeting peers and professionals in tech and would be happy to stay in touch.\n\nBest regards,\nPreethika Poojary`,
      };
    case 'Feedback':
      return {
        subject: 'Re: Thank You for Your Feedback — Preethika Poojary',
        body: `Hi ${firstName},\n\nThank you so much for taking the time to share your feedback! I truly appreciate your thoughts and insights.\n\nBest regards,\nPreethika Poojary`,
      };
    case 'Other':
    default:
      return {
        subject: 'Re: Your Message on My Portfolio — Preethika Poojary',
        body: `Hi ${firstName},\n\nThank you for reaching out via my portfolio! Please let me know in what ways I can help you, or share any additional details you'd like to discuss.\n\nBest regards,\nPreethika Poojary`,
      };
  }
}

export default function MessagesPage() {
  const [messages, setMessages] = useState([]);
  const [filter, setFilter] = useState('all'); // all | unread | read
  const [loading, setLoading] = useState(true);
  const [viewing, setViewing] = useState(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const load = () => {
    setLoading(true);
    const params = filter === 'all' ? {} : { isRead: filter === 'read' };
    messagesApi
      .list(params)
      .then((res) => setMessages(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [filter]);

  const applyUpdatedMessage = (updated) => {
    setMessages((prev) => {
      const next = prev.map((m) => (m._id === updated._id ? updated : m));
      if (filter === 'unread') return next.filter((m) => !m.isRead);
      if (filter === 'read') return next.filter((m) => m.isRead);
      return next;
    });
  };

  const open = async (msg) => {
    setViewing(msg);
    if (!msg.isRead) {
      const res = await messagesApi.toggleRead(msg._id);
      setViewing(res.data);
      applyUpdatedMessage(res.data);
    }
  };

  const toggleRead = async (msg, e) => {
    e.stopPropagation();
    const res = await messagesApi.toggleRead(msg._id);
    applyUpdatedMessage(res.data);
  };

  const remove = async (msg, e) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to move this message to Trash?')) return;
    await messagesApi.remove(msg._id);
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold">Messages</h1>
          <p className="text-sm text-muted">Contact form submissions from your public site.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {['all', 'unread', 'read'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-lg px-3 py-1.5 text-sm capitalize ${
                filter === f ? 'bg-primary/10 text-primary' : 'text-muted hover:bg-slate-100'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="card divide-y divide-slate-100 p-0">
        {loading ? (
          <p className="p-6 text-sm text-muted">Loading messages…</p>
        ) : messages.length === 0 ? (
          <p className="p-6 text-sm text-muted">No messages yet.</p>
        ) : (
          messages.map((msg) => (
            <div
              key={msg._id}
              onClick={() => open(msg)}
              className={`flex cursor-pointer items-start gap-3 px-4 py-3.5 hover:bg-slate-50/60 sm:px-5 ${
                msg.isRead ? '' : 'bg-primary/5'
              }`}
            >
              <span className="mt-1 shrink-0 text-muted">
                {msg.isRead ? <FiCheckCircle /> : <FiMail className="text-primary" />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <p className={`text-sm text-[#22221F] ${msg.isRead ? 'font-medium' : 'font-semibold'}`}>
                      {msg.name}
                    </p>
                    {msg.purpose && (
                      <span className="shrink-0 rounded-full bg-[#E9E5DC] px-2 py-0.5 text-[11px] font-medium text-[#22221F]">
                        {msg.purpose}
                      </span>
                    )}
                    {msg.company && (
                      <span className="hidden truncate text-xs text-muted sm:inline">· {msg.company}</span>
                    )}
                  </div>
                  <span className="shrink-0 text-xs text-muted">
                    {new Date(msg.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="mt-1 truncate text-xs text-muted">{msg.message}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <IconTooltip label={msg.isRead ? 'Mark as unread' : 'Mark as read'}>
                  <button
                    onClick={(e) => toggleRead(msg, e)}
                    className="rounded p-1.5 text-muted hover:bg-slate-100"
                    aria-label={msg.isRead ? 'Mark unread' : 'Mark read'}
                  >
                    {msg.isRead ? <FiMail /> : <FiCheckCircle />}
                  </button>
                </IconTooltip>
                <IconTooltip label="Move to Trash">
                  <button onClick={(e) => remove(msg, e)} className="rounded p-1.5 text-red-500 hover:bg-red-50" aria-label="Delete">
                    <FiTrash2 />
                  </button>
                </IconTooltip>
              </div>
            </div>
          ))
        )}
      </div>

      {viewing && (() => {
        const reply = buildPurposeReply(viewing);
        const replyHref = buildMailtoHref(viewing.email, reply);
        const initials = String(viewing.name || '?')
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() || '')
          .join('');
        return (
          <AdminDrawer
            isOpen={!!viewing}
            title={viewing.purpose || viewing.subject || 'Message'}
            onClose={() => {
              setViewing(null);
              setCopiedEmail(false);
            }}
          >
            <div className="space-y-6 text-sm">
              {/* Sender Header Card */}
              <div className="flex items-start gap-3.5 border border-[#DCD9D1] bg-[#E9E5DC]/35 p-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#DCD9D1] bg-[#22221F] font-display text-sm font-medium text-[#F6F4EF]">
                  {initials || 'M'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="truncate font-display text-lg font-medium text-[#22221F]">
                      {viewing.name}
                    </h3>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                        viewing.isRead
                          ? 'border-[#DCD9D1] bg-[#F6F4EF] text-[#89877F]'
                          : 'border-[#22221F] bg-[#22221F] text-[#F6F4EF]'
                      }`}
                    >
                      {viewing.isRead ? 'Read' : 'Unread'}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-[#89877F]">{viewing.email}</p>
                  <p className="mt-1.5 text-[11px] text-[#89877F]">
                    Received {new Date(viewing.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Structured Metadata */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="border border-[#DCD9D1] bg-[#F6F4EF] p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#89877F]">
                    Purpose
                  </p>
                  <p className="mt-1 font-medium text-[#22221F]">
                    {viewing.purpose || viewing.subject || 'General'}
                  </p>
                </div>
                <div className="border border-[#DCD9D1] bg-[#F6F4EF] p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#89877F]">
                    Company / Organization
                  </p>
                  <p className="mt-1 font-medium text-[#22221F]">
                    {viewing.company || 'Not specified'}
                  </p>
                </div>
              </div>

              {(viewing.linkedinUrl || viewing.githubUrl || viewing.portfolioUrl) && (
                <div className="flex flex-wrap gap-2.5">
                  {viewing.linkedinUrl && (
                    <a
                      href={viewing.linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 border border-[#DCD9D1] bg-[#F6F4EF] px-3 py-1.5 text-xs font-medium text-[#22221F] transition-colors hover:border-[#22221F]"
                    >
                      LinkedIn <FiExternalLink size={12} />
                    </a>
                  )}
                  {viewing.githubUrl && (
                    <a
                      href={viewing.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 border border-[#DCD9D1] bg-[#F6F4EF] px-3 py-1.5 text-xs font-medium text-[#22221F] transition-colors hover:border-[#22221F]"
                    >
                      GitHub <FiExternalLink size={12} />
                    </a>
                  )}
                  {viewing.portfolioUrl && (
                    <a
                      href={viewing.portfolioUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 border border-[#DCD9D1] bg-[#F6F4EF] px-3 py-1.5 text-xs font-medium text-[#22221F] transition-colors hover:border-[#22221F]"
                    >
                      Portfolio <FiExternalLink size={12} />
                    </a>
                  )}
                </div>
              )}

              {/* Message Content */}
              <div className="border border-[#DCD9D1] bg-[#F6F4EF] p-4">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#89877F]">
                  Message
                </p>
                <p className="whitespace-pre-line text-sm leading-relaxed text-[#22221F]">
                  {viewing.message}
                </p>
              </div>

              {/* Action Bar */}
              <div className="flex flex-wrap items-center gap-2.5 border-t border-[#DCD9D1] pt-4">
                {replyHref && (
                  <a
                    href={replyHref}
                    className="btn-primary inline-flex items-center justify-center gap-2 text-xs"
                  >
                    <FiSend size={13} />
                    Reply via Email
                  </a>
                )}

                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(viewing.email || '');
                      setCopiedEmail(true);
                      setTimeout(() => setCopiedEmail(false), 1500);
                    } catch {}
                  }}
                  className="btn-secondary inline-flex items-center justify-center gap-1.5 text-xs"
                >
                  {copiedEmail ? <FiCheck size={13} /> : <FiCopy size={13} />}
                  {copiedEmail ? 'Copied Email' : 'Copy Email'}
                </button>

                <button
                  type="button"
                  onClick={async (e) => {
                    await toggleRead(viewing, e);
                    setViewing((v) => (v ? { ...v, isRead: !v.isRead } : null));
                  }}
                  className="btn-secondary inline-flex items-center justify-center gap-1.5 text-xs"
                >
                  {viewing.isRead ? <FiMail size={13} /> : <FiCheckCircle size={13} />}
                  {viewing.isRead ? 'Mark Unread' : 'Mark Read'}
                </button>
              </div>
            </div>
          </AdminDrawer>
        );
      })()}
    </div>
  );
}
