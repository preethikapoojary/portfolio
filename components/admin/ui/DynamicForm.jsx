'use client';
import { useEffect, useState } from 'react';
import { FiArrowDown, FiArrowUp } from 'react-icons/fi';
import ImageUploader from './ImageUploader';
import PdfUploader from './PdfUploader';
import RichTextEditor from './RichTextEditor';

/**
 * Renders form fields from a config array so each module page only needs to
 * declare its shape, not build a bespoke form. Supported types: text,
 * textarea, richtext, number, date, checkbox, select, tags (comma-separated
 * array), lines (one-per-line array, e.g. bullet responsibilities), image
 * (single mediaSchema), images (array of mediaSchema), pdf (single document),
 * custom (provide a `render(value, onChange)` function for complex fields).
 */
function makeSlug(text) {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function sanitizeSlugInput(text) {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]+/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-+/, '');
}

function makeUniqueSlug(text, existingSlugs = []) {
  const base = makeSlug(text);
  if (!base) return '';
  const taken = new Set(existingSlugs.map((s) => makeSlug(s)));
  let candidate = base;
  let counter = 2;
  while (taken.has(candidate)) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
}

export default function DynamicForm({
  fields,
  values,
  onChange,
  existingSlugs = [],
  slugSource,
}) {
  const hasSlugField = fields.some((f) => f.key === 'slug');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

  useEffect(() => {
    setSlugManuallyEdited(false);
  }, [values?._id]);

  const takenSet = new Set(existingSlugs.map((s) => makeSlug(s)));
  const currentSlug = makeSlug(values.slug);
  const slugConflict = hasSlugField && currentSlug && takenSet.has(currentSlug);

  const sourceKey =
    slugSource && fields.some((f) => f.key === slugSource)
      ? slugSource
      : fields.some((f) => f.key === 'title')
        ? 'title'
        : fields.some((f) => f.key === 'name')
          ? 'name'
          : fields.some((f) => f.key === 'role')
            ? 'role'
            : null;

  const set = (key, value) => {
    const next = { ...values, [key]: value };
    if (key === 'slug') {
      if (!value) {
        setSlugManuallyEdited(false);
        next.slug = '';
      } else {
        setSlugManuallyEdited(true);
        next.slug = sanitizeSlugInput(value);
      }
    } else if (sourceKey && key === sourceKey && hasSlugField && !slugManuallyEdited) {
      next.slug = makeUniqueSlug(value, existingSlugs);
    }
    onChange(next);
  };

  return (
    <div className="space-y-4">
      {fields.map((field) => {
        if (field.visibleWhen && !field.visibleWhen(values)) return null;
        return (
          <div key={field.key}>
            <label className="label">{field.label}</label>
            {renderField(field, values, set)}
            {field.key === 'slug' && slugConflict && (
              <p className="mt-1 text-xs text-red-600">
                This slug is already in use. Every item must have a unique slug/URL.
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

function renderField(field, values, set) {
  const value = values[field.key];

  switch (field.type) {
    case 'textarea':
      return (
        <div>
          <textarea
            className="input"
            rows={field.rows || 3}
            maxLength={field.maxLength}
            value={value || ''}
            onChange={(e) => set(field.key, e.target.value)}
          />
          {field.maxLength && (
            <p className="mt-1 text-right text-[11px] text-[#89877F]">
              {String(value || '').length}/{field.maxLength} characters
            </p>
          )}
        </div>
      );

    case 'richtext':
      return <RichTextEditor value={value} onChange={(html) => set(field.key, html)} />;

    case 'number': {
      const effectiveMin =
        field.min !== undefined
          ? field.min
          : field.key === 'order' || field.key === 'homeOrder'
            ? 0
            : undefined;
      return (
        <input
          type="number"
          className="input"
          min={effectiveMin}
          max={field.max}
          value={value ?? ''}
          onKeyDown={(e) => {
            if (effectiveMin !== undefined && effectiveMin >= 0 && (e.key === '-' || e.key === 'e' || e.key === 'E')) {
              e.preventDefault();
            }
          }}
          onChange={(e) => {
            if (e.target.value === '') {
              set(field.key, '');
              return;
            }
            let num = Number(e.target.value);
            if (Number.isNaN(num)) return;
            if (effectiveMin !== undefined) num = Math.max(effectiveMin, num);
            if (field.max !== undefined) num = Math.min(field.max, num);
            set(field.key, num);
          }}
        />
      );
    }

    case 'date':
      return (
        <input
          type="date"
          className="input"
          value={value ? String(value).slice(0, 10) : ''}
          onChange={(e) => set(field.key, e.target.value)}
        />
      );

    case 'datetime': {
      const toLocalInput = (iso) => {
        if (!iso) return '';
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return '';
        const pad = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
      };
      return (
        <input
          type="datetime-local"
          className="input"
          value={toLocalInput(value)}
          onChange={(e) => {
            const v = e.target.value;
            set(field.key, v ? new Date(v).toISOString() : null);
          }}
        />
      );
    }

    case 'checkbox':
      return (
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-slate-300"
          checked={!!value}
          onChange={(e) => set(field.key, e.target.checked)}
        />
      );

    case 'select':
      return (
        <select className="input" value={value || field.options[0]} onChange={(e) => set(field.key, e.target.value)}>
          {field.options.map((opt) => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      );

    case 'tags':
      return (
        <input
          className="input"
          placeholder="Comma-separated (e.g. React, Node.js, MongoDB)"
          value={(value || []).join(', ')}
          onChange={(e) => set(field.key, e.target.value.split(',').map((s) => s.trim()).filter(Boolean))}
        />
      );

    case 'lines':
      return (
        <textarea
          className="input"
          rows={field.rows || 4}
          placeholder={field.placeholder || 'One item per line'}
          value={(value || []).join('\n')}
          onChange={(e) => set(field.key, e.target.value.split('\n').map((s) => s.trim()).filter(Boolean))}
        />
      );

    case 'image':
      return (
        <ImageUploader
          value={value}
          onChange={(media) => set(field.key, media)}
          folder={field.folder || 'portfolio/images'}
          isAvatar={field.key === 'avatar'}
        />
      );

    case 'pdf':
      return <PdfUploader value={value} onChange={(media) => set(field.key, media)} />;

    case 'images': {
      const items = value || [];
      const moveItem = (idx, dir) => {
        const target = idx + dir;
        if (target < 0 || target >= items.length) return;
        const next = [...items];
        const [moved] = next.splice(idx, 1);
        next.splice(target, 0, moved);
        set(field.key, next);
      };
      return (
        <div className="space-y-4">
          {items.map((img, i) => (
            <div key={i} className="space-y-2 border border-[#DCD9D1] bg-[#E9E5DC]/20 p-3">
              <div className="flex items-center justify-between text-[11px] font-medium text-[#89877F]">
                <span className="font-mono">Order #{i + 1}</span>
                {items.length > 1 && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={i === 0}
                      onClick={() => moveItem(i, -1)}
                      className="rounded border border-[#DCD9D1] bg-[#F6F4EF] p-1 text-[#89877F] transition-colors hover:border-[#22221F] hover:text-[#22221F] disabled:opacity-30"
                      title="Move up"
                      aria-label="Move up"
                    >
                      <FiArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      disabled={i === items.length - 1}
                      onClick={() => moveItem(i, 1)}
                      className="rounded border border-[#DCD9D1] bg-[#F6F4EF] p-1 text-[#89877F] transition-colors hover:border-[#22221F] hover:text-[#22221F] disabled:opacity-30"
                      title="Move down"
                      aria-label="Move down"
                    >
                      <FiArrowDown size={12} />
                    </button>
                  </div>
                )}
              </div>
              <ImageUploader
                value={img}
                onChange={(media) => {
                  const next = [...items];
                  if (media) next[i] = { ...media, caption: img?.caption || media.caption || '' };
                  else next.splice(i, 1);
                  set(field.key, next);
                }}
              />
              <input
                type="text"
                className="input text-xs"
                placeholder="Caption / figcaption (optional)"
                value={img?.caption ?? img?.alt ?? ''}
                onChange={(e) => {
                  const next = [...items];
                  next[i] = { ...img, caption: e.target.value, alt: e.target.value };
                  set(field.key, next);
                }}
              />
            </div>
          ))}
          <ImageUploader value={null} onChange={(media) => media && set(field.key, [...items, media])} />
        </div>
      );
    }

    case 'custom':
      return field.render(value, (v) => set(field.key, v), values);

    default:
      return (
        <input
          className="input"
          required={Boolean(field.required)}
          value={value || ''}
          onChange={(e) => set(field.key, e.target.value)}
          onBlur={
            field.key === 'slug'
              ? (e) => set('slug', makeSlug(e.target.value))
              : undefined
          }
        />
      );
  }
}
