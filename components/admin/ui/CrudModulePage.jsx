'use client';
import { useEffect, useState } from 'react';
import { FiPlus } from 'react-icons/fi';
import DataTable from './DataTable';
import SearchBar from './SearchBar';
import DynamicForm from './DynamicForm';
import AdminDrawer from './AdminDrawer';
import Modal from './Modal';
import { getEditIdFromUrl, setEditIdInUrl } from '@/utils/adminEditUrl';
import { useAdminToast } from '@/context/AdminToastContext';

/**
 * The single generic page every content module (Education, Skills, Projects,
 * Experience, Certificates, Achievements, Gallery, Blog, Coding Profiles)
 * is built from. A module page is just this component + its own config —
 * see e.g. EducationPage.jsx for the ~20-line usage.
 */
export default function CrudModulePage({
  title,
  description,
  api,
  columns,
  fields,
  emptyValues,
  hasOrder = true,
  hasVisibility = true,
  wideForm = false,
}) {
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formValues, setFormValues] = useState(emptyValues);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const toast = useAdminToast();

  const load = async (page = 1) => {
    const res = await api.list({ page, search: search || undefined });
    const nextRows = res.data || [];
    setRows(nextRows);
    setMeta(res.meta || { page: 1, totalPages: 1 });
    return nextRows;
  };

  useEffect(() => {
    load(1).then(async (loadedRows) => {
      const editId = getEditIdFromUrl();
      if (!editId) return;
      let target = loadedRows.find((r) => String(r._id) === String(editId) || String(r.slug) === String(editId));
      if (!target && typeof api.get === 'function') {
        try {
          const single = await api.get(editId);
          target = single?.data || null;
        } catch {
          target = null;
        }
      }
      if (target) {
        setEditing(target);
        setFormValues(target);
        setFormError('');
        setModalOpen(true);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const closeModal = () => {
    setModalOpen(false);
    setEditIdInUrl(null);
  };

  const openCreate = () => {
    setEditing(null);
    setFormValues(emptyValues);
    setFormError('');
    setEditIdInUrl(null);
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setFormValues(row);
    setFormError('');
    setEditIdInUrl(row.slug || row._id);
    setModalOpen(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (editing) await api.update(editing._id, formValues);
      else await api.create(formValues);
      closeModal();
      await load(meta.page);
      toast.success(editing ? `${title} updated` : `${title} created`);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Failed to save changes.';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const remove = (row) => {
    setDeleteTarget(row);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.remove(deleteTarget._id);
      setDeleteTarget(null);
      await load(meta.page);
      toast.success('Moved to Trash');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to move item to Trash.');
    } finally {
      setDeleting(false);
    }
  };

  const toggleVisibility = async (row) => {
    try {
      await api.toggleVisibility(row._id);
      await load(meta.page);
      toast.success('Visibility updated');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update visibility.');
    }
  };

  const handleReorder = async (nextRows, updates) => {
    setRows(nextRows); // optimistic
    try {
      await api.reorder(
        updates?.length
          ? updates
          : nextRows.map((item, i) => ({ id: item._id, order: item.order ?? i + 1 }))
      );
      toast.success('Sort order updated');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update sort order.');
      await load(meta.page);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold">{title}</h1>
          {description && <p className="text-sm text-muted">{description}</p>}
        </div>
        <button onClick={openCreate} className="btn-primary flex w-fit items-center gap-2">
          <FiPlus /> Add new
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchBar onSearch={setSearch} placeholder={`Search ${title.toLowerCase()}…`} />
        {hasOrder && (
          <p className="text-xs text-muted">
            Drag rows to reorder sort order
          </p>
        )}
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        onEdit={openEdit}
        onDelete={remove}
        onToggleVisibility={hasVisibility ? toggleVisibility : undefined}
        onReorder={hasOrder ? handleReorder : undefined}
        page={meta.page}
        totalPages={meta.totalPages}
        onPageChange={load}
      />

      {modalOpen && (
        <AdminDrawer
          isOpen={modalOpen}
          title={editing ? `Edit ${title}` : `Add ${title}`}
          onClose={closeModal}
          maxWidth={wideForm ? '760px' : '560px'}
        >
          <form onSubmit={submit}>
            {formError && (
              <p className="mb-4 border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {formError}
              </p>
            )}
            <DynamicForm
              fields={fields}
              values={formValues}
              onChange={setFormValues}
              existingSlugs={rows
                .filter((r) => r._id !== editing?._id)
                .map((r) => r.slug)
                .filter(Boolean)}
            />
            <div className="mt-6 flex justify-end gap-3 border-t border-[#DCD9D1] pt-4">
              <button type="button" onClick={closeModal} className="btn-secondary">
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
          title="Move to Trash?"
          onClose={() => {
            if (!deleting) setDeleteTarget(null);
          }}
        >
          <div className="space-y-4">
            <p className="text-sm text-[#22221F]">
              Are you sure you want to move{' '}
              <strong>
                {deleteTarget.title || deleteTarget.name || deleteTarget.role || 'this item'}
              </strong>{' '}
              to Trash?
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
