'use client';
import { useEffect, useState } from 'react';
import { FiCheck, FiPlus, FiX } from 'react-icons/fi';
import CrudModulePage from '@/components/admin/ui/CrudModulePage';
import { projectCategoriesApi, projectsApi } from '@/lib/adminApi/endpoints';

function CategorySelectField({ value, onChange }) {
  const [categories, setCategories] = useState([]);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    projectCategoriesApi
      .list()
      .then((res) => {
        if (active && Array.isArray(res?.data)) {
          setCategories(res.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const options = Array.from(
    new Set([
      ...categories,
      ...(value && value.trim() ? [value.trim()] : []),
    ])
  );

  const handleAddCategory = async () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setSaving(true);
    setError('');
    try {
      const res = await projectCategoriesApi.create(trimmed);
      if (Array.isArray(res?.data)) {
        setCategories(res.data);
      } else {
        setCategories((prev) => Array.from(new Set([...prev, trimmed])));
      }
      onChange(trimmed);
      setNewName('');
      setAdding(false);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to add category');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <select
          className="input flex-1"
          value={value || ''}
          onChange={(e) => {
            if (e.target.value === '__ADD_NEW__') {
              setAdding(true);
            } else {
              onChange(e.target.value);
            }
          }}
        >
          <option value="">Select category…</option>
          {options.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
          <option value="__ADD_NEW__">+ Add New Category…</option>
        </select>

        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="btn-secondary inline-flex shrink-0 items-center gap-1 text-xs"
          title="Add new category"
        >
          <FiPlus size={13} /> New
        </button>
      </div>

      {adding && (
        <div className="flex items-center gap-2 border border-[#DCD9D1] bg-[#E9E5DC]/30 p-2">
          <input
            type="text"
            className="input flex-1"
            placeholder="Enter new category name..."
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCategory();
              }
            }}
          />
          <button
            type="button"
            disabled={saving || !newName.trim()}
            onClick={handleAddCategory}
            className="btn-primary inline-flex items-center gap-1 text-xs disabled:opacity-50"
          >
            <FiCheck size={13} /> {saving ? 'Saving…' : 'Add'}
          </button>
          <button
            type="button"
            onClick={() => {
              setAdding(false);
              setNewName('');
              setError('');
            }}
            className="btn-secondary p-2 text-xs"
            aria-label="Cancel"
          >
            <FiX size={13} />
          </button>
        </div>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

const fields = [
  { key: 'title', label: 'Title', type: 'text' },
  { key: 'slug', label: 'Slug (optional — auto-generated from title)', type: 'text' },
  {
    key: 'category',
    label: 'Category',
    type: 'custom',
    render: (value, onChange) => <CategorySelectField value={value} onChange={onChange} />,
  },
  { key: 'shortDescription', label: 'Short Description', type: 'textarea', rows: 2 },
  { key: 'longDescription', label: 'Full Description', type: 'richtext' },
  { key: 'coverImage', label: 'Cover Image (shown on the project card — separate from screenshots)', type: 'image' },
  { key: 'screenshots', label: 'Screenshots', type: 'images' },
  { key: 'technologies', label: 'Technologies', type: 'tags' },
  { key: 'githubUrl', label: 'GitHub URL', type: 'text' },
  { key: 'liveDemoUrl', label: 'Live Demo URL', type: 'text' },
  { key: 'videoUrl', label: 'Video URL', type: 'text' },
  { key: 'reportPdf', label: 'Project Report PDF (optional)', type: 'pdf' },
  { key: 'order', label: 'Sort Order (Projects Page)', type: 'number', min: 1 },
  { key: 'homeOrder', label: 'Home Page Order (1, 2, 3… leave empty to hide from Home priority)', type: 'number', min: 1 },
];

const columns = [
  {
    key: 'thumb',
    label: '',
    render: (row) =>
      row.coverImage?.url || row.screenshots?.[0]?.url ? (
        <img src={row.coverImage?.url || row.screenshots[0].url} alt="" className="h-10 w-14 rounded object-cover" />
      ) : (
        <div className="h-10 w-14 rounded bg-slate-100" />
      ),
  },
  { key: 'title', label: 'Title' },
  { key: 'category', label: 'Category' },
  { key: 'order', label: 'Order', render: (row) => row.order ?? 0 },
  {
    key: 'homeOrder',
    label: 'Home',
    render: (row) => (row.homeOrder !== null && row.homeOrder !== undefined ? `#${row.homeOrder}` : '—'),
  },
];

export default function ProjectsPage() {
  return (
    <CrudModulePage
      title="Projects"
      description="Your portfolio projects — cover image, screenshots, links, tech stack, full case-study content, and an optional report."
      api={projectsApi}
      columns={columns}
      fields={fields}
      wideForm
      emptyValues={{
        title: '',
        slug: '',
        category: '',
        shortDescription: '',
        longDescription: '',
        coverImage: null,
        screenshots: [],
        technologies: [],
        githubUrl: '',
        liveDemoUrl: '',
        videoUrl: '',
        reportPdf: null,
        order: 1,
        homeOrder: '',
      }}
    />
  );
}
