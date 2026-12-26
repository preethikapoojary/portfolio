'use client';
import { useEffect, useState } from 'react';
import { FiPlus } from 'react-icons/fi';
import DataTable from './DataTable';
import ReorderableList from './ReorderableList';
import SearchBar from './SearchBar';
import DynamicForm from './DynamicForm';
import AdminDrawer from './AdminDrawer';
import { getEditIdFromUrl, setEditIdInUrl } from '@/utils/adminEditUrl';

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
  const [reorderMode, setReorderMode] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formValues, setFormValues] = useState(emptyValues);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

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
    setEditIdInUrl(row._id);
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
    } catch (err) {
      setFormError(err?.response?.data?.message || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row) => {
    if (!window.confirm('Are you sure you want to move this item to Trash?')) return;
    await api.remove(row._id);
    await load(meta.page);
  };

  const toggleVisibility = async (row) => {
    await api.toggleVisibility(row._id);
    await load(meta.page);
  };

  const handleReorder = async (next) => {
    setRows(next); // optimistic
    await api.reorder(next.map((item, i) => ({ id: item._id, order: i })));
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
          <button onClick={() => setReorderMode((m) => !m)} className="btn-secondary">
            {reorderMode ? 'Done reordering' : 'Reorder'}
          </button>
        )}
      </div>

      {reorderMode ? (
        <ReorderableList
          items={rows}
          onReorder={handleReorder}
          renderItem={(row) => <span>{row[columns[0].key] || row.title || row.name}</span>}
        />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          onEdit={openEdit}
          onDelete={remove}
          onToggleVisibility={hasVisibility ? toggleVisibility : undefined}
          page={meta.page}
          totalPages={meta.totalPages}
          onPageChange={load}
        />
      )}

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
    </div>
  );
}
