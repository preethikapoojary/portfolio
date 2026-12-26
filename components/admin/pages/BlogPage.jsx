'use client';
import { FiPlus, FiTrash2 } from 'react-icons/fi';
import CrudModulePage from '@/components/admin/ui/CrudModulePage';
import { blogApi } from '@/lib/adminApi/endpoints';
import { formatCalendarDate } from '@/utils/date';

function TocItemsEditor({ value, onChange }) {
  const items = Array.isArray(value) ? value : [];

  const add = () =>
    onChange([...items, { label: '', id: '', level: 2 }]);

  const update = (idx, key, val) =>
    onChange(items.map((item, i) => (i === idx ? { ...item, [key]: val } : item)));

  const remove = (idx) =>
    onChange(items.filter((_, i) => i !== idx));

  return (
    <div className="space-y-2.5">
      <p className="text-xs text-muted">
        Leave empty to auto-generate the Table of Contents from your article&apos;s H2/H3 headings.
      </p>
      {items.map((item, idx) => (
        <div key={idx} className="flex flex-wrap items-center gap-2 border border-[#DCD9D1] bg-[#E9E5DC]/20 p-2.5">
          <select
            className="input w-24 shrink-0"
            value={item.level || 2}
            onChange={(e) => update(idx, 'level', Number(e.target.value))}
          >
            <option value={2}>H2</option>
            <option value={3}>H3</option>
          </select>
          <input
            type="text"
            className="input min-w-[180px] flex-1"
            placeholder="Heading label (e.g. 1. Overview)"
            value={item.label || ''}
            onChange={(e) => update(idx, 'label', e.target.value)}
          />
          <input
            type="text"
            className="input w-40 shrink-0"
            placeholder="Custom #id (optional)"
            value={item.id || ''}
            onChange={(e) => update(idx, 'id', e.target.value)}
          />
          <button
            type="button"
            onClick={() => remove(idx)}
            className="rounded border border-red-200 p-2 text-red-500 hover:bg-red-50"
            aria-label="Remove TOC item"
          >
            <FiTrash2 size={13} />
          </button>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={add}
          className="btn-secondary inline-flex items-center gap-1.5 text-xs"
        >
          <FiPlus size={13} /> Add Manual TOC Item
        </button>
        {items.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="border border-[#DCD9D1] px-3 py-1.5 text-xs text-muted hover:border-[#22221F] hover:text-ink"
          >
            Clear (Use Auto Headings)
          </button>
        )}
      </div>
    </div>
  );
}

const fields = [
  { key: 'coverImage', label: 'Cover Image', type: 'image' },
  { key: 'title', label: 'Title', type: 'text' },
  { key: 'slug', label: 'Slug (optional — auto-generated from title)', type: 'text' },
  { key: 'category', label: 'Category', type: 'text' },
  { key: 'readMin', label: 'Read Time (minutes)', type: 'number', min: 1 },
  { key: 'excerpt', label: 'Excerpt', type: 'textarea', rows: 2 },
  { key: 'content', label: 'Content', type: 'richtext' },
  { key: 'showToc', label: 'Show Table of Contents on Blog Page', type: 'checkbox' },
  {
    key: 'tocItems',
    label: 'Manual Table of Contents (Optional)',
    type: 'custom',
    visibleWhen: (vals) => vals?.showToc !== false,
    render: (value, onChange) => <TocItemsEditor value={value} onChange={onChange} />,
  },
  { key: 'tags', label: 'Tags', type: 'tags' },
  { key: 'status', label: 'Status', type: 'select', options: ['draft', 'scheduled', 'published'] },
  {
    key: 'scheduledAt',
    label: 'Schedule Publish Date & Time',
    type: 'datetime',
    visibleWhen: (vals) => vals?.status === 'scheduled',
  },
  { key: 'order', label: 'Sort Order (Blog Page)', type: 'number', min: 1 },
  { key: 'homeOrder', label: 'Home Page Order (1, 2, 3… leave empty to hide from Home priority)', type: 'number', min: 1 },
];

const columns = [
  {
    key: 'thumb',
    label: '',
    render: (row) =>
      row.coverImage?.url ? (
        <img src={row.coverImage.url} alt="" className="h-10 w-14 rounded object-cover" />
      ) : (
        <div className="h-10 w-14 rounded bg-slate-100" />
      ),
  },
  { key: 'title', label: 'Title' },
  {
    key: 'status',
    label: 'Status',
    render: (row) => (
      <span
        className={`rounded-full px-2 py-0.5 text-xs ${
          row.status === 'published'
            ? 'bg-emerald-50 text-emerald-600'
            : row.status === 'scheduled'
              ? 'bg-amber-50 text-amber-700'
              : 'bg-slate-100 text-muted'
        }`}
      >
        {row.status}
      </span>
    ),
  },
  {
    key: 'readMin',
    label: 'Read Time',
    render: (row) => `${row.readMin || 5} min`,
  },
  {
    key: 'publishedAt',
    label: 'Published / Scheduled',
    render: (row) => {
      if (row.status === 'scheduled' && row.scheduledAt) {
        return new Date(row.scheduledAt).toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        });
      }
      return row.publishedAt ? formatCalendarDate(row.publishedAt) : '—';
    },
  },
  { key: 'order', label: 'Order', render: (row) => row.order ?? 0 },
  {
    key: 'homeOrder',
    label: 'Home',
    render: (row) => (row.homeOrder !== null && row.homeOrder !== undefined ? `#${row.homeOrder}` : '—'),
  },
];

export default function BlogPage() {
  return (
    <CrudModulePage
      title="Blog"
      description="Articles authored with the rich text editor. Toggle visibility to publish/unpublish."
      api={blogApi}
      columns={columns}
      fields={fields}
      wideForm
      emptyValues={{
        title: '',
        slug: '',
        category: 'General',
        readMin: 5,
        showToc: true,
        tocItems: [],
        excerpt: '',
        content: '',
        coverImage: null,
        tags: [],
        status: 'draft',
        scheduledAt: null,
        order: 1,
        homeOrder: '',
      }}
    />
  );
}
