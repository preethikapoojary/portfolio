'use client';

import { useEffect, useState } from 'react';
import { settingsApi } from '@/lib/adminApi/endpoints';
import ImageUploader from '@/components/admin/ui/ImageUploader';
import { useAdminToast } from '@/context/AdminToastContext';

export default function HeroPage() {
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState('');
  const toast = useAdminToast();

  useEffect(() => {
    settingsApi.get().then((res) => setSettings(res.data));
  }, []);

  if (!settings) return <p className="text-muted">Loading…</p>;

  const hero = settings.hero || {};
  const setHero = (key, value) =>
    setSettings({
      ...settings,
      hero: {
        ...hero,
        [key]: value,
      },
    });

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    setError('');
    try {
      const res = await settingsApi.update(settings);
      setSettings(res.data);
      setSavedNotice(true);
      toast.success('Hero section saved');
      setTimeout(() => setSavedNotice(false), 2500);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Failed to save Hero section.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Hero Section</h1>
          <p className="text-sm text-muted">
            Edit the top Hero banner on the home page. All fields are stored in Supabase.
          </p>
        </div>
        {savedNotice && (
          <span className="text-xs font-medium text-emerald-700">
            Hero section saved to database.
          </span>
        )}
      </div>

      <form onSubmit={save} className="space-y-6">
        <section className="card space-y-4">
          <div>
            <h2 className="font-medium">Hero Photo</h2>
            <p className="mt-1 text-xs text-muted">
              Dedicated image for the Hero section on the home page (independent from About Photo). If empty, falls back to your About Photo.
            </p>
          </div>
          <ImageUploader
            value={hero.photo}
            onChange={(media) => setHero('photo', media || null)}
            folder="portfolio/hero"
          />
        </section>

        <section className="card space-y-4">
          <h2 className="font-medium">Headline &amp; Intro</h2>
          <div>
            <label className="label">Headline</label>
            <input
              className="input"
              placeholder="Hi, I'm Preethika."
              value={hero.headline || ''}
              onChange={(e) => setHero('headline', e.target.value)}
            />
          </div>
          <div>
            <label className="label">Subheadline / Intro</label>
            <textarea
              className="input"
              rows={3}
              placeholder="Leave blank to fall back to your Profile Professional Title"
              value={hero.subheadline || ''}
              onChange={(e) => setHero('subheadline', e.target.value)}
            />
          </div>
        </section>

        <section className="card space-y-4">
          <h2 className="font-medium">Action Buttons</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Primary CTA Text</label>
              <input
                className="input"
                placeholder="View Projects"
                value={hero.ctaText || ''}
                onChange={(e) => setHero('ctaText', e.target.value)}
              />
            </div>
            <div>
              <label className="label">Primary CTA Link</label>
              <input
                className="input"
                placeholder="#projects"
                value={hero.ctaLink || ''}
                onChange={(e) => setHero('ctaLink', e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Resume Button Text</label>
              <input
                className="input"
                placeholder="Download Resume"
                value={hero.resumeText || ''}
                onChange={(e) => setHero('resumeText', e.target.value)}
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-[#22221F]">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300"
                  checked={hero.showResumeButton !== false}
                  onChange={(e) => setHero('showResumeButton', e.target.checked)}
                />
                Show Resume Button in Hero
              </label>
            </div>
          </div>
        </section>

        {error && <p className="text-xs text-red-600">{error}</p>}

        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save Hero Section'}
        </button>
      </form>
    </div>
  );
}
