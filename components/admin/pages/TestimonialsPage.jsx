'use client';
import { useEffect, useState } from 'react';
import { FiCheck, FiX, FiEdit2, FiTrash2, FiEye, FiEyeOff } from 'react-icons/fi';
import { MdDragIndicator } from 'react-icons/md';
import { testimonialsApi } from '@/lib/adminApi/endpoints';
import axiosClient from '@/lib/adminApi/axiosClient';
import AdminDrawer from '@/components/admin/ui/AdminDrawer';
import Modal from '@/components/admin/ui/Modal';
import DynamicForm from '@/components/admin/ui/DynamicForm';
import IconTooltip from '@/components/admin/ui/IconTooltip';
import { getEditIdFromUrl, setEditIdInUrl } from '@/utils/adminEditUrl';
import { useDragReorder } from '@/utils/useDragReorder';
import { useAdminToast } from '@/context/AdminToastContext';

const STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-600',
  approved: 'bg-emerald-50 text-emerald-600',
  rejected: 'bg-red-50 text-red-600',
};

const editFields = [
  { key: 'avatar', label: 'Profile Photo', type: 'image' },
  { key: 'name', label: 'Full Name', type: 'text' },
  { key: 'slug', label: 'Slug (auto-generated from name)', type: 'text' },
  { key: 'role', label: 'Role / Designation', type: 'text' },
  { key: 'email', label: 'Email', type: 'text' },
  { key: 'linkedinUrl', label: 'LinkedIn URL', type: 'text' },
  { key: 'linkedinVerified', label: 'Verified LinkedIn Link (show on public site)', type: 'checkbox' },
  { key: 'githubUrl', label: 'GitHub URL', type: 'text' },
  { key: 'githubVerified', label: 'Verified GitHub Link (show on public site)', type: 'checkbox' },
  { key: 'portfolioUrl', label: 'Portfolio URL', type: 'text' },
  { key: 'portfolioVerified', label: 'Verified Portfolio Link (show on public site)', type: 'checkbox' },
  { key: 'message', label: 'Testimonial (max 290 chars)', type: 'textarea', rows: 4, maxLength: 290 },
  { key: 'order', label: 'Sort Order (Testimonials Page)', type: 'number', min: 1 },
  { key: 'homeOrder', label: 'Home Page Order (1, 2, 3… leave empty to hide from Home priority)', type: 'number', min: 1 },
  { key: 'status', label: 'Approval Status', type: 'select', options: ['pending', 'approved', 'rejected'] },
];

export default function TestimonialsPage() {
  const [items, setItems] = useState([]);
  const [signins, setSignins] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const toast = useAdminToast();
  const {
    draggedId,
    dragOverId,
    handleDragStart,
    handleDragOver,
    handleDragLeave,
    handleDragEnd,
    computeReorder,
  } = useDragReorder();

  const handleDropRow = async (e, targetId) => {
    e.preventDefault();
    const sourceId = draggedId || e.dataTransfer.getData('text/plain');
    handleDragEnd();
    if (!sourceId || String(sourceId) === String(targetId)) return;
    const result = computeReorder(items, items, sourceId, targetId);
    if (!result || result.updates.length === 0) return;
    setItems(result.nextAll);
    try {
      await testimonialsApi.reorder(result.updates);
      toast.success('Sort order updated');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update sort order.');
      load();
    }
  };

  const load = () => {
    setLoading(true);
    if (filter === 'signins') {
      axiosClient
        .get('/admin/testimonials/signins')
        .then((res) => setSignins(res.data?.data || []))
        .catch(() => setSignins([]))
        .finally(() => setLoading(false));
      return;
    }
    const params = filter === 'all' ? {} : { status: filter };
    testimonialsApi
      .list(params)
      .then((res) => {
        const list = res.data || [];
        setItems(list);
        const editId = getEditIdFromUrl();
        if (editId) {
          const target = list.find((t) => String(t._id) === String(editId) || String(t.slug) === String(editId));
          if (target) setEditing(target);
        }
      })
      .finally(() => setLoading(false));
  };

  const openEdit = (item) => {
    setEditing(item);
    setEditIdInUrl(item.slug || item._id);
  };

  const closeEdit = () => {
    setEditing(null);
    setEditIdInUrl(null);
  };

  useEffect(() => { load(); }, [filter]);

  const approve = async (id) => {
    try {
      await testimonialsApi.approve(id);
      toast.success('Testimonial approved');
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to approve testimonial.');
    }
  };
  const reject = async (id) => {
    try {
      await testimonialsApi.reject(id);
      toast.success('Testimonial rejected');
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to reject testimonial.');
    }
  };
  const toggleVisibility = async (id) => {
    try {
      await testimonialsApi.toggleVisibility(id);
      toast.success('Visibility updated');
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update visibility.');
    }
  };
  const remove = (id) => {
    const target = items.find((t) => t._id === id) || { _id: id };
    setDeleteTarget(target);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await testimonialsApi.remove(deleteTarget._id);
      setDeleteTarget(null);
      toast.success('Moved to Trash');
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to move testimonial to Trash.');
    } finally {
      setDeleting(false);
    }
  };

  const submitEdit = async (e) => {
    e.preventDefault();
    if (String(editing?.message || '').trim().length > 290) {
      const msg = 'Testimonial message must be 290 characters or less.';
      toast.error(msg);
      return;
    }
    setSaving(true);
    try {
      await testimonialsApi.update(editing._id, editing);
      closeEdit();
      toast.success('Testimonial updated');
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update testimonial.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold">Testimonials</h1>
          <p className="text-sm text-muted">Only approved & visible testimonials show on the public site.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { key: 'all', label: 'All' },
            { key: 'approved', label: 'Approved' },
            { key: 'pending', label: 'Pending' },
            { key: 'rejected', label: 'Rejected' },
            { key: 'signins', label: 'Logged In Users' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`border px-3 py-1.5 text-xs font-medium uppercase tracking-[0.08em] transition-colors ${
                filter === tab.key
                  ? 'border-[#22221F] bg-[#22221F] text-[#F6F4EF]'
                  : 'border-[#DCD9D1] text-muted hover:border-[#22221F] hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filter === 'signins' ? (
        <div className="border border-[#DCD9D1] bg-[#F6F4EF]">
          {loading ? (
            <p className="p-6 text-sm text-muted">Loading signed-in users…</p>
          ) : signins.length === 0 ? (
            <p className="p-6 text-sm text-muted">
              No Google sign-ins recorded yet.
            </p>
          ) : (
            <>
              <div className="divide-y divide-[#DCD9D1] md:hidden">
                {signins.map((u) => (
                  <div key={u.id} className="space-y-2 p-4">
                    <div className="flex items-center gap-3">
                      {u.avatar_url ? (
                        <img
                          src={u.avatar_url}
                          alt={u.name || u.email}
                          className="h-9 w-9 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E9E5DC] text-xs font-medium text-[#22221F]">
                          {(u.name || u.email || '?').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">
                          {u.name || '—'}
                        </p>
                        <p className="truncate text-xs text-muted">{u.email}</p>
                      </div>
                      <span className="border border-[#DCD9D1] px-2 py-0.5 text-[10px] font-medium text-muted">
                        {u.login_count || 1}x
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
                      <span>First: {u.first_login_at ? new Date(u.first_login_at).toLocaleString() : '—'}</span>
                      <span>Latest: {u.last_login_at ? new Date(u.last_login_at).toLocaleString() : '—'}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#DCD9D1] bg-[#E9E5DC]/40 text-xs uppercase tracking-[0.08em] text-muted">
                    <tr>
                      <th className="px-4 py-3 font-medium">User</th>
                      <th className="px-4 py-3 font-medium">Email</th>
                      <th className="px-4 py-3 font-medium">First Login</th>
                      <th className="px-4 py-3 font-medium">Latest Login</th>
                      <th className="px-4 py-3 text-right font-medium">Logins</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCD9D1]">
                    {signins.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {u.avatar_url ? (
                              <img
                                src={u.avatar_url}
                                alt={u.name || u.email}
                                className="h-8 w-8 rounded-full object-cover"
                              />
                            ) : (
                              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E9E5DC] text-xs font-medium text-[#22221F]">
                                {(u.name || u.email || '?').charAt(0).toUpperCase()}
                              </div>
                            )}
                            <span className="font-medium text-ink">{u.name || '—'}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted">{u.email}</td>
                        <td className="px-4 py-3 text-xs text-muted">
                          {u.first_login_at ? new Date(u.first_login_at).toLocaleString() : '—'}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted">
                          {u.last_login_at ? new Date(u.last_login_at).toLocaleString() : '—'}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs text-ink">
                          {u.login_count || 1}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      ) : (
      <div className="border border-[#DCD9D1] bg-[#F6F4EF]">
        {loading ? (
          <p className="p-6 text-sm text-muted">Loading testimonials…</p>
        ) : items.length === 0 ? (
          <p className="p-6 text-sm text-muted">No testimonials in this filter.</p>
        ) : (
          <>
          {/* Mobile Card View */}
          <div className="divide-y divide-[#DCD9D1] md:hidden">
            {items.map((t) => (
              <div
                key={t._id}
                draggable
                onDragStart={(e) => handleDragStart(e, t._id)}
                onDragOver={(e) => handleDragOver(e, t._id)}
                onDragLeave={handleDragLeave}
                onDragEnd={handleDragEnd}
                onDrop={(e) => handleDropRow(e, t._id)}
                className={`space-y-3 p-4 transition-opacity ${
                  draggedId === t._id ? 'opacity-45' : ''
                } ${dragOverId === t._id ? 'shadow-[inset_0_2px_0_#22221F]' : ''}`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className="mt-1 shrink-0 cursor-grab p-1 text-muted hover:text-[#22221F] active:cursor-grabbing"
                    aria-label="Drag to reorder"
                  >
                    <MdDragIndicator size={16} />
                  </span>
                  {t.avatar?.url ? (
                    <img src={t.avatar.url} alt={t.name} className="h-10 w-10 shrink-0 rounded-full object-cover" />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-muted">
                      {t.name?.[0]}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-[#22221F]">{t.name}</p>
                    {t.role && (
                      <p className="text-xs text-muted">{t.role}</p>
                    )}
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-full px-2 py-0.5 text-xs ${STATUS_STYLES[t.status]}`}>{t.status}</span>
                      {!t.isVisible && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-muted">Hidden</span>}
                      <span className="text-xs text-muted">Order: {t.order ?? 0}</span>
                      {t.homeOrder !== null && t.homeOrder !== undefined && (
                        <span className="text-xs text-muted">Home: #{t.homeOrder}</span>
                      )}
                    </div>
                  </div>
                </div>
                <p className="text-sm text-[#22221F]">{t.message}</p>
                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#DCD9D1]/60 pt-2.5">
                  {t.status !== 'approved' && (
                    <button onClick={() => approve(t._id)} className="inline-flex h-8 w-8 items-center justify-center border border-emerald-200 text-emerald-600 hover:bg-emerald-50" aria-label="Approve">
                      <FiCheck size={14} />
                    </button>
                  )}
                  {t.status !== 'rejected' && (
                    <button onClick={() => reject(t._id)} className="inline-flex h-8 w-8 items-center justify-center border border-red-200 text-red-500 hover:bg-red-50" aria-label="Reject">
                      <FiX size={14} />
                    </button>
                  )}
                  <button onClick={() => toggleVisibility(t._id)} className="inline-flex h-8 w-8 items-center justify-center border border-[#DCD9D1] text-muted hover:border-[#22221F]" aria-label="Toggle visibility">
                    {t.isVisible ? <FiEye size={14} /> : <FiEyeOff size={14} />}
                  </button>
                  <button onClick={() => openEdit(t)} className="inline-flex h-8 w-8 items-center justify-center border border-[#DCD9D1] text-[#22221F] hover:border-[#22221F]" aria-label="Edit">
                    <FiEdit2 size={14} />
                  </button>
                  <button onClick={() => remove(t._id)} className="inline-flex h-8 w-8 items-center justify-center border border-red-200 text-red-500 hover:bg-red-50" aria-label="Delete">
                    <FiTrash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View */}
          <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#DCD9D1] bg-[#E9E5DC]/40 text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="w-9 px-2 py-3" aria-label="Reorder" />
                <th className="px-4 py-3 font-medium">Testimonial</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Order</th>
                <th className="px-4 py-3 font-medium">Home</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCD9D1]">
              {items.map((t) => (
                <tr
                  key={t._id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, t._id)}
                  onDragOver={(e) => handleDragOver(e, t._id)}
                  onDragLeave={handleDragLeave}
                  onDragEnd={handleDragEnd}
                  onDrop={(e) => handleDropRow(e, t._id)}
                  className={`align-top transition-colors hover:bg-[#E9E5DC]/20 ${
                    draggedId === t._id ? 'opacity-45' : ''
                  } ${dragOverId === t._id ? 'shadow-[inset_0_2px_0_#22221F]' : ''}`}
                >
                  <td className="w-9 px-2 py-3">
                    <span
                      className="inline-flex cursor-grab items-center justify-center p-1 text-muted hover:text-[#22221F] active:cursor-grabbing"
                      aria-label="Drag to reorder"
                      title="Drag to reorder sort order"
                    >
                      <MdDragIndicator size={16} />
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-3">
                      {t.avatar?.url ? (
                        <img src={t.avatar.url} alt={t.name} className="h-10 w-10 shrink-0 rounded-full object-cover" />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-muted">
                          {t.name?.[0]}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-medium text-[#22221F]">{t.name}</p>
                        {(t.role || t.company) && (
                          <p className="text-xs text-muted">
                            {t.role} {t.company ? `· ${t.company}` : ''}
                          </p>
                        )}
                        <p className="mt-1.5 text-sm text-[#22221F]">{t.message}</p>
                        {(t.linkedinUrl || t.githubUrl || t.portfolioUrl || t.email) && (
                          <p className="mt-1 text-xs text-muted">
                            {t.email && <span>{t.email} </span>}
                            {t.linkedinUrl && (
                              <a href={t.linkedinUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                                LinkedIn{t.linkedinVerified ? ' ✓' : ' (unverified)'}
                              </a>
                            )}{' '}
                            {t.githubUrl && (
                              <a href={t.githubUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                                GitHub{t.githubVerified ? ' ✓' : ' (unverified)'}
                              </a>
                            )}{' '}
                            {t.portfolioUrl && (
                              <a href={t.portfolioUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                                Portfolio{t.portfolioVerified ? ' ✓' : ' (unverified)'}
                              </a>
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex flex-wrap gap-1.5">
                      <span className={`rounded-full px-2 py-0.5 text-xs ${STATUS_STYLES[t.status]}`}>{t.status}</span>
                      {!t.isVisible && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-muted">Hidden</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-[#22221F]">{t.order ?? 0}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-[#22221F]">
                    {t.homeOrder !== null && t.homeOrder !== undefined ? `#${t.homeOrder}` : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      {t.status !== 'approved' && (
                        <IconTooltip label="Approve">
                          <button onClick={() => approve(t._id)} className="rounded p-1.5 text-emerald-600 hover:bg-emerald-50" aria-label="Approve">
                            <FiCheck />
                          </button>
                        </IconTooltip>
                      )}
                      {t.status !== 'rejected' && (
                        <IconTooltip label="Reject">
                          <button onClick={() => reject(t._id)} className="rounded p-1.5 text-red-500 hover:bg-red-50" aria-label="Reject">
                            <FiX />
                          </button>
                        </IconTooltip>
                      )}
                      <IconTooltip label={t.isVisible ? 'Hide from public' : 'Show on public'}>
                        <button onClick={() => toggleVisibility(t._id)} className="rounded p-1.5 text-muted hover:bg-slate-100" aria-label="Toggle visibility">
                          {t.isVisible ? <FiEye /> : <FiEyeOff />}
                        </button>
                      </IconTooltip>
                      <IconTooltip label="Edit">
                        <button onClick={() => openEdit(t)} className="rounded p-1.5 text-muted hover:bg-slate-100" aria-label="Edit">
                          <FiEdit2 />
                        </button>
                      </IconTooltip>
                      <IconTooltip label="Move to Trash">
                        <button onClick={() => remove(t._id)} className="rounded p-1.5 text-red-500 hover:bg-red-50" aria-label="Delete">
                          <FiTrash2 />
                        </button>
                      </IconTooltip>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          </>
        )}
      </div>
      )}

      {editing && (
        <AdminDrawer isOpen={!!editing} title="Edit Testimonial" onClose={closeEdit} maxWidth="640px">
          <form onSubmit={submitEdit}>
            <DynamicForm
              fields={editFields}
              values={editing}
              onChange={setEditing}
              existingSlugs={items
                .filter((r) => r._id !== editing?._id)
                .map((r) => r.slug)
                .filter(Boolean)}
            />
            <div className="mt-6 flex justify-end gap-3 border-t border-[#DCD9D1] pt-4">
              <button type="button" onClick={closeEdit} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </form>
        </AdminDrawer>
      )}
      {deleteTarget && (
        <Modal
          title="Move Testimonial to Trash?"
          onClose={() => {
            if (!deleting) setDeleteTarget(null);
          }}
        >
          <div className="space-y-4">
            <p className="text-sm text-[#22221F]">
              Are you sure you want to move{' '}
              <strong>{deleteTarget.name || 'this testimonial'}</strong> to Trash?
            </p>
            <p className="text-xs text-muted">
              You can restore it anytime from <strong>Trash</strong>, or permanently delete it there by entering your admin password.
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
                onClick={confirmDelete}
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
