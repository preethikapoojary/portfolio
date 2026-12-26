'use client';
import { useState } from 'react';
import { FiCrop, FiFolder, FiRefreshCw, FiTrash2, FiUpload } from 'react-icons/fi';
import axiosClient from '@/lib/adminApi/axiosClient';
import AssetPickerModal from './AssetPickerModal';
import ImageCropModal from '@/components/common/ImageCropModal';
import { getCroppedImageStyle } from '@/utils/croppedImage';
import { useAdminToast } from '@/context/AdminToastContext';

/**
 * Image field with live preview, manual path/URL input, Clear, /public/assets
 * picker modal, interactive non-destructive crop & preview, and direct upload.
 */
async function compressImageIfNeeded(file) {
  if (!file || !file.type?.startsWith('image/') || file.type === 'image/svg+xml') {
    return file;
  }
  if (file.size <= 3 * 1024 * 1024) return file;

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 2200;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
          resolve(new File([blob], `${baseName}.webp`, { type: 'image/webp' }));
        },
        'image/webp',
        0.88
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

export default function ImageUploader({ value, onChange, folder = 'portfolio/images', isAvatar = false }) {
  const [uploading, setUploading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pendingFile, setPendingFile] = useState(null);
  const [recropOpen, setRecropOpen] = useState(false);
  const [error, setError] = useState('');
  const toast = useAdminToast();

  const uploadFile = async (file, crop) => {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const prepared = await compressImageIfNeeded(file);
      const formData = new FormData();
      formData.append('file', prepared);
      formData.append('folder', folder);
      const res = await axiosClient.post('/admin/upload/image', formData);
      onChange({ ...res.data.data, alt: value?.alt || '', ...(crop ? { crop } : {}) });
      toast.success('Image uploaded');
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        (err?.response?.status === 413
          ? 'Image exceeds the 4.5 MB upload limit. Please try a smaller file.'
          : err?.message || 'Upload failed. Please try again.');
      setError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPendingFile(file);
  };

  const currentUrl = value?.url || '';
  const isCertificateFolder = /certificate/i.test(folder);
  const useCirclePreview = isAvatar || /profile|avatar/i.test(folder);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2.5">
        {currentUrl ? (
          <div
            className={`h-11 w-11 shrink-0 overflow-hidden border border-[#DCD9D1] ${
              useCirclePreview ? 'rounded-full' : 'rounded'
            }`}
          >
            <img
              src={currentUrl}
              alt={value?.alt || ''}
              style={getCroppedImageStyle(value)}
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center border border-dashed border-[#DCD9D1] bg-[#E9E5DC]/30 text-[10px] text-[#89877F] ${
              useCirclePreview ? 'rounded-full' : 'rounded'
            }`}
          >
            No img
          </div>
        )}

        <input
          type="text"
          className="input min-w-[160px] flex-1"
          placeholder="/assets/... or https://..."
          value={currentUrl}
          onChange={(e) => {
            const url = e.target.value;
            onChange(url ? { url, publicId: null, alt: value?.alt || '' } : null);
          }}
        />

        {currentUrl && (
          <>
            <button
              type="button"
              onClick={() => setRecropOpen(true)}
              className="btn-secondary inline-flex items-center gap-1.5 text-xs"
            >
              <FiCrop size={13} /> Edit (Crop)
            </button>
            <button
              type="button"
              onClick={() => onChange(null)}
              className="inline-flex items-center gap-1.5 border border-red-200 px-3 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
            >
              <FiTrash2 size={13} /> Clear
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="btn-secondary inline-flex items-center gap-1.5 text-xs"
        >
          <FiFolder size={13} /> Assets
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="btn-secondary inline-flex cursor-pointer items-center gap-1.5 text-xs">
          {currentUrl ? <FiRefreshCw size={13} /> : <FiUpload size={13} />}
          {uploading ? 'Uploading…' : currentUrl ? 'Replace / Change Image' : 'Upload Image'}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFile}
            disabled={uploading}
          />
        </label>
        <span className="text-[11px] text-[#89877F]">
          {isCertificateFolder
            ? 'Auto-converts to PNG · or pick from /public/assets.'
            : 'Auto-converts to WebP · or pick from /public/assets.'}
        </span>
      </div>

      {error && <p className="text-xs text-red-500">{error}</p>}

      <AssetPickerModal
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        defaultCategory="all"
        title={isCertificateFolder ? 'Select Certificate Image' : 'Select Asset'}
        onSelect={(assetPath) =>
          onChange({ url: assetPath, publicId: null, alt: value?.alt || '' })
        }
      />

      <ImageCropModal
        file={pendingFile}
        srcUrl={recropOpen ? currentUrl : ''}
        initialCrop={recropOpen ? value?.crop || null : null}
        defaultAspect={useCirclePreview ? 'circle' : isCertificateFolder ? 'original' : '16:10'}
        onCancel={() => {
          setPendingFile(null);
          setRecropOpen(false);
        }}
        onConfirm={({ file, crop }) => {
          if (file) {
            setPendingFile(null);
            uploadFile(file, crop);
          } else if (recropOpen && value) {
            setRecropOpen(false);
            onChange({ ...value, crop: crop || undefined });
          }
        }}
      />
    </div>
  );
}
