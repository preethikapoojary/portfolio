'use client';
import { useEffect, useState } from 'react';
import { settingsApi } from '@/lib/adminApi/endpoints';
import { DEFAULT_PAGE_COPY } from '@/utils/pageCopy';

const HOME_SECTION_LABELS = [
  { key: 'about', label: 'Home — About Section', hasSubtitle: true },
  { key: 'projects', label: 'Home — Projects Section', hasSubtitle: true },
  { key: 'experience', label: 'Home — Experience Section', hasSubtitle: true },
  { key: 'certificates', label: 'Home — Certificates Section', hasSubtitle: true },
  { key: 'blog', label: 'Home — Blogs Section', hasSubtitle: true },
  { key: 'testimonials', label: 'Home — Testimonials Section', hasSubtitle: true },
  { key: 'contact', label: 'Home — Contact Section', hasEyebrow: true },
];

const PAGE_LABELS = [
  { key: 'about', label: '/about Page Header' },
  { key: 'projects', label: '/projects Page Header' },
  { key: 'experience', label: '/experience Page Header' },
  { key: 'certificates', label: '/certificates Page Header' },
  { key: 'blog', label: '/blog Page Header' },
  { key: 'testimonials', label: '/testimonials Page Header' },
  { key: 'contact', label: '/contact Page Header' },
];

export default function SettingsPage() {
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    settingsApi.get().then((res) => setSettings(res.data));
  }, []);

  if (!settings) return <p className="text-muted">Loading…</p>;

  const setTheme = (key) => (e) =>
    setSettings({ ...settings, theme: { ...settings.theme, [key]: e.target.value } });
  const setHero = (key) => (e) =>
    setSettings({ ...settings, hero: { ...settings.hero, [key]: e.target.value } });

  const pageCopy = settings?.seo?.pageCopy || {};

  const setHomeCopy = (sectionKey, field, value) => {
    setSettings({
      ...settings,
      seo: {
        ...(settings.seo || {}),
        pageCopy: {
          ...pageCopy,
          home: {
            ...(pageCopy.home || {}),
            [sectionKey]: {
              ...(DEFAULT_PAGE_COPY.home[sectionKey] || {}),
              ...(pageCopy.home?.[sectionKey] || {}),
              [field]: value,
            },
          },
        },
      },
    });
  };

  const setSubPageCopy = (pageKey, field, value) => {
    setSettings({
      ...settings,
      seo: {
        ...(settings.seo || {}),
        pageCopy: {
          ...pageCopy,
          pages: {
            ...(pageCopy.pages || {}),
            [pageKey]: {
              ...(DEFAULT_PAGE_COPY.pages[pageKey] || {}),
              ...(pageCopy.pages?.[pageKey] || {}),
              [field]: value,
            },
          },
        },
      },
    });
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      const res = await settingsApi.update(settings);
      setSettings(res.data);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Site Settings</h1>
        {savedNotice && (
          <span className="text-xs font-medium text-emerald-700">
            Settings saved to database.
          </span>
        )}
      </div>

      <form onSubmit={save} className="space-y-6">
        <section className="card space-y-4">
          <h2 className="font-medium">Theme</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <ColorField label="Primary" value={settings.theme?.primaryColor} onChange={setTheme('primaryColor')} />
            <ColorField label="Secondary" value={settings.theme?.secondaryColor} onChange={setTheme('secondaryColor')} />
            <ColorField label="Accent" value={settings.theme?.accentColor} onChange={setTheme('accentColor')} />
          </div>
          <div>
            <label className="label">Font Family</label>
            <select
              className="input"
              value={settings.theme?.fontFamily || 'Inter'}
              onChange={setTheme('fontFamily')}
            >
              {['Inter', 'Space Grotesk', 'Poppins', 'Sora', 'Manrope'].map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>
        </section>

        <section className="card space-y-4">
          <h2 className="font-medium">Hero section</h2>
          <div>
            <label className="label">Headline</label>
            <input className="input" value={settings.hero?.headline || ''} onChange={setHero('headline')} />
          </div>
          <div>
            <label className="label">Subheadline</label>
            <textarea className="input" rows={2} value={settings.hero?.subheadline || ''} onChange={setHero('subheadline')} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">CTA Text</label>
              <input className="input" value={settings.hero?.ctaText || ''} onChange={setHero('ctaText')} />
            </div>
            <div>
              <label className="label">CTA Link</label>
              <input className="input" value={settings.hero?.ctaLink || ''} onChange={setHero('ctaLink')} />
            </div>
          </div>
        </section>

        <section className="card space-y-5">
          <div>
            <h2 className="font-medium">Home Section Headings &amp; Subtitles</h2>
            <p className="mt-1 text-xs text-muted">
              Edit headings and subtitles for every section on the home page.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {HOME_SECTION_LABELS.map((item) => {
              const vals = {
                ...(DEFAULT_PAGE_COPY.home[item.key] || {}),
                ...(pageCopy.home?.[item.key] || {}),
              };
              return (
                <div key={item.key} className="space-y-2.5 border border-[#DCD9D1] bg-[#E9E5DC]/20 p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#89877F]">
                    {item.label}
                  </p>
                  {item.hasEyebrow && (
                    <div>
                      <label className="label">Eyebrow</label>
                      <input
                        className="input"
                        value={vals.eyebrow || ''}
                        onChange={(e) => setHomeCopy(item.key, 'eyebrow', e.target.value)}
                      />
                    </div>
                  )}
                  <div>
                    <label className="label">Title / Headline</label>
                    <input
                      className="input"
                      value={vals.title || ''}
                      onChange={(e) => setHomeCopy(item.key, 'title', e.target.value)}
                    />
                  </div>
                  {item.hasSubtitle && (
                    <div>
                      <label className="label">Subtitle</label>
                      <input
                        className="input"
                        value={vals.subtitle || ''}
                        onChange={(e) => setHomeCopy(item.key, 'subtitle', e.target.value)}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="card space-y-5">
          <div>
            <h2 className="font-medium">Sub-Page Headers</h2>
            <p className="mt-1 text-xs text-muted">
              Edit the eyebrow, page title, and description shown at the top of each public page.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {PAGE_LABELS.map((item) => {
              const vals = {
                ...(DEFAULT_PAGE_COPY.pages[item.key] || {}),
                ...(pageCopy.pages?.[item.key] || {}),
              };
              return (
                <div key={item.key} className="space-y-2.5 border border-[#DCD9D1] bg-[#E9E5DC]/20 p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#89877F]">
                    {item.label}
                  </p>
                  <div>
                    <label className="label">Eyebrow</label>
                    <input
                      className="input"
                      value={vals.eyebrow || ''}
                      onChange={(e) => setSubPageCopy(item.key, 'eyebrow', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label">Title</label>
                    <input
                      className="input"
                      value={vals.title || ''}
                      onChange={(e) => setSubPageCopy(item.key, 'title', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label">Description</label>
                    <textarea
                      className="input"
                      rows={2}
                      value={vals.description || ''}
                      onChange={(e) => setSubPageCopy(item.key, 'description', e.target.value)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card space-y-4">
          <h2 className="font-medium">Footer</h2>
          <div>
            <label className="label">Footer tagline</label>
            <input
              className="input"
              placeholder="Information Science & Engineering student and aspiring Software Developer."
              value={settings.footerText || ''}
              onChange={(e) => setSettings({ ...settings, footerText: e.target.value })}
            />
          </div>
        </section>

        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Saving…' : 'Save settings'}
        </button>
      </form>
    </div>
  );
}

function ColorField({ label, value, onChange }) {
  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex items-center gap-2">
        <input type="color" value={value || '#000000'} onChange={onChange} className="h-9 w-9 rounded border border-slate-200" />
        <input className="input" value={value || ''} onChange={onChange} />
      </div>
    </div>
  );
}
