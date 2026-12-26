'use client';
import { useEffect, useState } from 'react';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import { sectionsApi } from '@/lib/adminApi/endpoints';
import ReorderableList from '@/components/admin/ui/ReorderableList';
import IconTooltip from '@/components/admin/ui/IconTooltip';
import { useAdminToast } from '@/context/AdminToastContext';

export default function SectionsPage() {
  const [sections, setSections] = useState([]);
  const toast = useAdminToast();

  const load = () => sectionsApi.list().then((res) => setSections(res.data));
  useEffect(() => { load(); }, []);

  const handleReorder = async (next) => {
    setSections(next); // optimistic
    try {
      await sectionsApi.reorder(next.map((s, i) => ({ id: s._id, order: i })));
      toast.success('Section order updated');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to reorder sections.');
      load();
    }
  };

  const toggleVisibility = async (section) => {
    try {
      const res = await sectionsApi.toggleVisibility(section._id);
      setSections((prev) => prev.map((s) => (s._id === section._id ? res.data : s)));
      toast.success('Section visibility updated');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update section visibility.');
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Sections</h1>
        <p className="text-sm text-muted">Drag to reorder, toggle to show/hide on the public site.</p>
      </div>

      <ReorderableList
        items={sections}
        onReorder={handleReorder}
        renderItem={(section) => (
          <div className="flex items-center justify-between">
            <span className={section.isVisible ? '' : 'text-muted line-through'}>{section.label}</span>
            <IconTooltip label={section.isVisible ? 'Hide section' : 'Show section'}>
              <button onClick={() => toggleVisibility(section)} className="rounded p-1.5 text-muted hover:bg-slate-100" aria-label="Toggle visibility">
                {section.isVisible ? <FiEye /> : <FiEyeOff />}
              </button>
            </IconTooltip>
          </div>
        )}
      />
    </div>
  );
}
