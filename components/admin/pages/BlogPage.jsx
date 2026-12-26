'use client';
import { FiArrowDown, FiArrowUp, FiEdit2, FiList, FiPlus, FiRefreshCw, FiTrash2 } from 'react-icons/fi';
import CrudModulePage from '@/components/admin/ui/CrudModulePage';
import { blogApi } from '@/lib/adminApi/endpoints';
import { formatCalendarDate } from '@/utils/date';
import { buildContentAndToc } from '@/utils/blogToc';

function TocItemsEditor({ value, onChange, content }) {
  const items = Array.isArray(value) ? value : [];
  const { autoToc } = buildContentAndToc(content || '');
  const isManual = items.length > 0;

  const add = () =>
    onChange([...items, { label: '', id: '', level: 2 }]);

  const update = (idx, key, val) =>
    onChange(items.map((item, i) => (i === idx ? { ...item, [key]: val } : item)));

  const remove = (idx) =>
    onChange(items.filter((_, i) => i !== idx));

  const move = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  return (
    <div className="space-y-3 border border-[#DCD9D1] bg-[#E9E5DC]/20 p-3.5">
      {!isManual ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#22221F]">
              <FiList size={13} />
              Auto-Generated TOC ({autoToc.length} headings found)
            </span>
            <div className="flex flex-wrap gap-2">
              {autoToc.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChange(autoToc)}
                  className="btn-secondary inline-flex items-center gap-1.5 text-xs"
                >
                  <FiEdit2 size={12} /> Edit Auto TOC
                </button>
              )}
              <button
                type="button"
                onClick={add}
                className="btn-secondary inline-flex items-center gap-1.5 text-xs"
              >
                <FiPlus size={12} /> Add Manual Item
              </button>
            </div>
          </div>

          {autoToc.length === 0 ? (
            <p className="text-xs text-muted">
              No H2/H3 headings detected in Content yet. Add headings in the editor above or add manual items.
            </p>
          ) : (
            <ol className="space-y-1.5 border-t border-[#DCD9D1] pt-2.5 text-xs text-[#22221F]">
              {autoToc.map((entry, idx) => (
                <li
                  key={`${entry.id}-${idx}`}
                  className={`flex items-center justify-between gap-2 ${
                    entry.level === 3 ? 'pl-4 text-muted' : 'font-medium'
                  }`}
                >
                  <span>
                    <span className="mr-1.5 font-mono text-[10px] uppercase text-muted">
                      H{entry.level}
                    </span>
                    {entry.label}
                  </span>
                  <span className="font-mono text-[10px] text-muted">#{entry.id}</span>
                </li>
              ))}
            </ol>
          )}
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#22221F]">
              Custom / Saved TOC ({items.length} items — saved to database on Save)
            </span>
            <div className="flex flex-wrap gap-2">
              {autoToc.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChange(autoToc)}
                  className="btn-secondary inline-flex items-center gap-1.5 text-xs"
                >
                  <FiRefreshCw size={12} /> Re-sync from Headings
                </button>
              )}
              <button
                type="button"
                onClick={() => onChange([])}
                className="border border-[#DCD9D1] px-2.5 py-1 text-xs text-muted hover:border-[#22221F] hover:text-ink"
              >
                Use Auto Only
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {items.map((item, idx) => (
              <div key={idx} className="flex flex-wrap items-center gap-2 border border-[#DCD9D1] bg-[#F6F4EF] p-2">
                <select
                  className="input w-20 shrink-0"
                  value={item.level || 2}
                  onChange={(e) => update(idx, 'level', Number(e.target.value))}
                >
                  <option value={2}>H2</option>
                  <option value={3}>H3</option>
                </select>
                <input
                  type="text"
                  className="input min-w-[160px] flex-1"
                  placeholder="Heading label"
                  value={item.label || ''}
                  onChange={(e) => update(idx, 'label', e.target.value)}
                />
                <input
                  type="text"
                  className="input w-36 shrink-0 font-mono text-xs"
                  placeholder="Anchor #id"
                  value={item.id || ''}
                  onChange={(e) => update(idx, 'id', e.target.value)}
                />
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => move(idx, -1)}
                  className="rounded border border-[#DCD9D1] p-1.5 text-muted hover:border-[#22221F] disabled:opacity-30"
                  aria-label="Move TOC item up"
                >
                  <FiArrowUp size={12} />
                </button>
                <button
                  type="button"
                  disabled={idx === items.length - 1}
                  onClick={() => move(idx, 1)}
                  className="rounded border border-[#DCD9D1] p-1.5 text-muted hover:border-[#22221F] disabled:opacity-30"
                  aria-label="Move TOC item down"
                >
                  <FiArrowDown size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => remove(idx)}
                  className="rounded border border-red-200 p-1.5 text-red-500 hover:bg-red-50"
                  aria-label="Remove TOC item"
                >
                  <FiTrash2 size={12} />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={add}
            className="btn-secondary inline-flex items-center gap-1.5 text-xs"
          >
            <FiPlus size={12} /> Add TOC Item
          </button>
        </>
      )}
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
    label: 'Table of Contents (Auto-Generated / Editable)',
    type: 'custom',
    visibleWhen: (vals) => vals?.showToc !== false,
    render: (value, onChange, allValues) => (
      <TocItemsEditor value={value} onChange={onChange} content={allValues?.content} />
    ),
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
