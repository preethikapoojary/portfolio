'use client';
import { useEffect, useState } from 'react';
import { FiMail, FiCheckCircle, FiTrash2 } from 'react-icons/fi';
import { messagesApi } from '@/lib/adminApi/endpoints';
import AdminDrawer from '@/components/admin/ui/AdminDrawer';
import IconTooltip from '@/components/admin/ui/IconTooltip';

export default function MessagesPage() {
  const [messages, setMessages] = useState([]);
  const [filter, setFilter] = useState('all'); // all | unread | read
  const [loading, setLoading] = useState(true);
  const [viewing, setViewing] = useState(null);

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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Messages</h1>
          <p className="text-sm text-muted">Contact form submissions from your public site.</p>
        </div>
        <div className="flex gap-2">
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
              className={`flex cursor-pointer items-start gap-3 px-5 py-3 hover:bg-slate-50/60 ${
                msg.isRead ? '' : 'bg-primary/5'
              }`}
            >
              <span className="mt-1 text-muted">{msg.isRead ? <FiCheckCircle /> : <FiMail className="text-primary" />}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <p className={`truncate text-sm ${msg.isRead ? '' : 'font-semibold'}`}>{msg.name}</p>
                    {msg.purpose && (
                      <span className="shrink-0 rounded-full bg-[#E9E5DC] px-2 py-0.5 text-[11px] font-medium text-[#22221F]">
                        {msg.purpose}
                      </span>
                    )}
                    {msg.company && (
                      <span className="hidden truncate text-xs text-muted sm:inline">· {msg.company}</span>
                    )}
                  </div>
                  <span className="shrink-0 text-xs text-muted">{new Date(msg.createdAt).toLocaleDateString()}</span>
                </div>
                <p className="truncate text-xs text-muted">{msg.message}</p>
              </div>
              <div className="flex shrink-0 gap-1">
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

      {viewing && (
        <AdminDrawer isOpen={!!viewing} title={viewing.purpose || viewing.subject || 'Message'} onClose={() => setViewing(null)}>
          <div className="space-y-4 text-sm">
            <div>
              <p><span className="text-muted">From:</span> {viewing.name} ({viewing.email})</p>
              {viewing.purpose && <p className="mt-1"><span className="text-muted">Purpose:</span> {viewing.purpose}</p>}
              {viewing.company && <p className="mt-1"><span className="text-muted">Company / Organization:</span> {viewing.company}</p>}
              {(viewing.linkedinUrl || viewing.githubUrl) && (
                <p className="mt-1 flex flex-wrap gap-3">
                  {viewing.linkedinUrl && (
                    <a href={viewing.linkedinUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                      LinkedIn
                    </a>
                  )}
                  {viewing.githubUrl && (
                    <a href={viewing.githubUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                      GitHub
                    </a>
                  )}
                </p>
              )}
            </div>
            <p className="whitespace-pre-line border-t border-[#DCD9D1] pt-4 leading-relaxed">{viewing.message}</p>
            <p className="text-xs text-muted">{new Date(viewing.createdAt).toLocaleString()}</p>
          </div>
        </AdminDrawer>
      )}
    </div>
  );
}
