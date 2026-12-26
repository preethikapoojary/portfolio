'use client';
import { useEffect, useState } from 'react';
import { FiArrowDown, FiArrowUp, FiCamera, FiCrop, FiFolder, FiRefreshCw, FiTrash2, FiUpload } from 'react-icons/fi';
import CrudModulePage from '@/components/admin/ui/CrudModulePage';
import IconTooltip from '@/components/admin/ui/IconTooltip';
import AssetPickerModal from '@/components/admin/ui/AssetPickerModal';
import ImageCropModal from '@/components/common/ImageCropModal';
import { getCroppedImageStyle } from '@/utils/croppedImage';
import { certificatesApi, experienceApi } from '@/lib/adminApi/endpoints';
import axiosClient from '@/lib/adminApi/axiosClient';

function ExperienceLinkSelect({ value, onChange }) {
  const [experiences, setExperiences] = useState([]);
  const [customMode, setCustomMode] = useState(false);

  useEffect(() => {
    let active = true;
    experienceApi
      .list()
      .then((res) => {
        if (active && Array.isArray(res?.data)) {
          setExperiences(res.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const matchesExisting =
    Boolean(value) &&
    experiences.some((exp) => (exp.slug || exp._id) === value);
  const isCustom = customMode || (Boolean(value) && !matchesExisting);

  return (
    <div className="space-y-2">
      <select
        className="input w-full min-w-0 max-w-full truncate"
        value={isCustom ? '__custom__' : value || ''}
        onChange={(e) => {
          const next = e.target.value;
          if (next === '__custom__') {
            setCustomMode(true);
            if (matchesExisting) onChange('');
          } else {
            setCustomMode(false);
            onChange(next);
          }
        }}
      >
        <option value="">None (no linked experience)</option>
        {experiences.map((exp) => {
          const expSlug = exp.slug || exp._id;
          const fullLabel = `${exp.role}${exp.company ? ` — ${exp.company}` : ''}`;
          const shortLabel = fullLabel.length > 58 ? `${fullLabel.slice(0, 55)}…` : fullLabel;
          return (
            <option key={exp._id || expSlug} value={expSlug} title={fullLabel}>
              {shortLabel}
            </option>
          );
        })}
        <option value="__custom__">+ Custom URL…</option>
      </select>

      {isCustom && (
        <input
          type="text"
          className="input"
          placeholder="/experience/slug or https://..."
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}

function EventPhotosEditor({ value, onChange }) {
  const [uploading, setUploading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [cropTarget, setCropTarget] = useState(null); // { idx, file?, srcUrl? }
  const [error, setError] = useState('');
  const photos = Array.isArray(value) ? value : [];

  const uploadSingleFile = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', 'portfolio/certificates');
    const res = await axiosClient.post('/admin/upload/image', formData);
    return res.data.data;
  };

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    setError('');
    try {
      const uploaded = [];
      for (const file of files) {
        const data = await uploadSingleFile(file);
        uploaded.push({ ...data, caption: '' });
      }
      onChange([...photos, ...uploaded]);
    } catch (err) {
      setError(err?.response?.data?.message || 'Photo upload failed. Please try again.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleReplaceFile = (idx, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCropTarget({ idx, file });
  };

  const updateCaption = (idx, caption) => {
    onChange(photos.map((p, i) => (i === idx ? { ...p, caption, alt: caption } : p)));
  };

  const removePhoto = (idx) => {
    onChange(photos.filter((_, i) => i !== idx));
  };

  const movePhoto = (idx, direction) => {
    const target = idx + direction;
    if (target < 0 || target >= photos.length) return;
    const next = [...photos];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-xs font-medium text-[#22221F]">
          <FiCamera size={14} />
          Event Photos / Image Gallery ({photos.length})
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="btn-secondary inline-flex items-center gap-1.5 text-xs"
          >
            <FiFolder size={13} /> Assets
          </button>
          <label className="btn-secondary inline-flex cursor-pointer items-center gap-1.5 text-xs">
            <FiUpload size={13} />
            {uploading ? 'Uploading…' : 'Upload Photo'}
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleUpload}
              disabled={uploading}
            />
          </label>
        </div>
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}

      {photos.length > 0 && (
        <div className="space-y-2.5">
          {photos.map((photo, idx) => (
            <div
              key={`${photo.publicId || photo.url}-${idx}`}
              className="flex items-center gap-3 border border-[#DCD9D1] bg-[#F6F4EF] p-2.5"
            >
              <span className="w-6 shrink-0 text-center font-mono text-[11px] font-medium text-[#89877F]">
                #{idx + 1}
              </span>
              <div className="h-12 w-14 shrink-0 overflow-hidden rounded border border-[#DCD9D1]">
                <img
                  src={photo.url}
                  alt={photo.caption || photo.alt || ''}
                  style={getCroppedImageStyle(photo)}
                  className="h-full w-full object-cover"
                />
              </div>
              <input
                type="text"
                className="input flex-1"
                placeholder="Image caption (optional)"
                value={photo.caption ?? photo.alt ?? ''}
                onChange={(e) => updateCaption(idx, e.target.value)}
              />
              <div className="flex shrink-0 items-center gap-1">
                <IconTooltip label="Edit (Crop)">
                  <button
                    type="button"
                    onClick={() => setCropTarget({ idx, srcUrl: photo.url })}
                    className="rounded border border-[#DCD9D1] p-1.5 text-[#89877F] transition-colors hover:border-[#22221F] hover:text-[#22221F]"
                    aria-label="Edit (Crop) photo"
                  >
                    <FiCrop size={13} />
                  </button>
                </IconTooltip>
                <IconTooltip label="Replace / Change photo">
                  <label className="cursor-pointer rounded border border-[#DCD9D1] p-1.5 text-[#89877F] transition-colors hover:border-[#22221F] hover:text-[#22221F]">
                    <FiRefreshCw size={13} />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleReplaceFile(idx, e)}
                      disabled={uploading}
                    />
                  </label>
                </IconTooltip>
                <IconTooltip label="Move up">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => movePhoto(idx, -1)}
                    className="rounded border border-[#DCD9D1] p-1.5 text-[#89877F] transition-colors hover:border-[#22221F] hover:text-[#22221F] disabled:opacity-30"
                    aria-label="Move photo up"
                  >
                    <FiArrowUp size={13} />
                  </button>
                </IconTooltip>
                <IconTooltip label="Move down">
                  <button
                    type="button"
                    disabled={idx === photos.length - 1}
                    onClick={() => movePhoto(idx, 1)}
                    className="rounded border border-[#DCD9D1] p-1.5 text-[#89877F] transition-colors hover:border-[#22221F] hover:text-[#22221F] disabled:opacity-30"
                    aria-label="Move photo down"
                  >
                    <FiArrowDown size={13} />
                  </button>
                </IconTooltip>
              </div>
              <IconTooltip label="Remove photo">
                <button
                  type="button"
                  onClick={() => removePhoto(idx)}
                  className="rounded border border-red-200 p-2 text-red-500 transition-colors hover:bg-red-50"
                  aria-label="Remove photo"
                >
                  <FiTrash2 size={14} />
                </button>
              </IconTooltip>
            </div>
          ))}
        </div>
      )}

      <AssetPickerModal
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        defaultCategory="all"
        title="Select Event Photo"
        onSelect={(assetPath) =>
          onChange([...photos, { url: assetPath, publicId: null, caption: '' }])
        }
      />

      <ImageCropModal
        file={cropTarget?.file || null}
        srcUrl={cropTarget?.srcUrl || ''}
        initialCrop={cropTarget ? photos[cropTarget.idx]?.crop || null : null}
        defaultAspect="original"
        onCancel={() => setCropTarget(null)}
        onConfirm={async ({ file, crop }) => {
          const targetIdx = cropTarget?.idx;
          setCropTarget(null);
          if (targetIdx === undefined || targetIdx === null) return;
          if (file) {
            setUploading(true);
            setError('');
            try {
              const data = await uploadSingleFile(file);
              onChange(
                photos.map((p, i) =>
                  i === targetIdx
                    ? { ...p, ...data, ...(crop ? { crop } : { crop: undefined }) }
                    : p
                )
              );
            } catch (err) {
              setError(err?.response?.data?.message || 'Photo replace failed.');
            } finally {
              setUploading(false);
            }
          } else {
            onChange(
              photos.map((p, i) =>
                i === targetIdx ? { ...p, crop: crop || undefined } : p
              )
            );
          }
        }}
      />
    </div>
  );
}

const fields = [
  { key: 'image', label: 'Certificate Image', type: 'image', folder: 'portfolio/certificates' },
  { key: 'title', label: 'Title', type: 'text' },
  { key: 'slug', label: 'Slug (optional — auto-generated from title)', type: 'text' },
  { key: 'issuer', label: 'Issuer', type: 'text' },
  { key: 'credentialUrl', label: 'Credential URL', type: 'text' },
  {
    key: 'experienceSlug',
    label: 'Linked Experience (optional — shows experience link on card)',
    type: 'custom',
    render: (value, onChange) => <ExperienceLinkSelect value={value} onChange={onChange} />,
  },
  { key: 'issueDate', label: 'Issue Date', type: 'date' },
  { key: 'order', label: 'Sort Order (Certificates Page)', type: 'number', min: 1 },
  { key: 'homeOrder', label: 'Home Page Order (1, 2, 3… leave empty to hide from Home priority)', type: 'number', min: 1 },
  { key: 'galleryHeading', label: 'Gallery Section Heading (Optional)', type: 'text' },
  {
    key: 'eventPhotos',
    label: 'Event Photos / Image Gallery',
    type: 'custom',
    render: (value, onChange) => <EventPhotosEditor value={value} onChange={onChange} />,
  },
];

const columns = [
  {
    key: 'thumb',
    label: '',
    render: (row) =>
      row.image?.url ? (
        <img src={row.image.url} alt="" className="h-10 w-10 rounded object-cover" />
      ) : (
        <div className="h-10 w-10 rounded bg-slate-100" />
      ),
  },
  { key: 'title', label: 'Title' },
  { key: 'issuer', label: 'Issuer' },
  { key: 'order', label: 'Order', render: (row) => row.order ?? 0 },
  {
    key: 'homeOrder',
    label: 'Home',
    render: (row) => (row.homeOrder !== null && row.homeOrder !== undefined ? `#${row.homeOrder}` : '—'),
  },
  {
    key: 'issueDate',
    label: 'Issued',
    render: (row) => (row.issueDate ? new Date(row.issueDate).getFullYear() : '—'),
  },
];

export default function CertificatesPage() {
  return (
    <CrudModulePage
      title="Certificates"
      description="Courses and credentials shown on the public site."
      api={certificatesApi}
      columns={columns}
      fields={fields}
      emptyValues={{
        title: '',
        slug: '',
        issuer: '',
        image: null,
        credentialUrl: '',
        experienceSlug: '',
        order: 1,
        homeOrder: '',
        galleryHeading: '',
        eventPhotos: [],
      }}
    />
  );
}
