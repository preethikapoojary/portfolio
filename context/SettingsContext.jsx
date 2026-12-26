'use client';
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api, { peekCache } from '@/api/endpoints';

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [profile, setProfile] = useState(null);
  const [settings, setSettings] = useState(null);
  const [sections, setSections] = useState([]);
  const [hasBlogs, setHasBlogs] = useState(false);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchInitialData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const results = await Promise.allSettled([
        api.getProfile(),
        api.getSettings(),
        api.getSections(),
        api.getBlogPosts(),
      ]);

      const profileRes = results[0];
      const settingsRes = results[1];
      const sectionsRes = results[2];
      const blogRes = results[3];

      if (profileRes.status === 'fulfilled' && profileRes.value) {
        setProfile(profileRes.value);
      }
      if (settingsRes.status === 'fulfilled' && settingsRes.value) {
        setSettings(settingsRes.value);
      }
      if (sectionsRes.status === 'fulfilled') {
        setSections(sectionsRes.value || []);
      }
      if (blogRes.status === 'fulfilled') {
        setHasBlogs(Array.isArray(blogRes.value) && blogRes.value.length > 0);
      } else {
        setHasBlogs(false);
      }

      if (profileRes.status === 'rejected' || !profileRes.value) {
        setError(
          (profileRes.reason && profileRes.reason.message) ||
            'Unable to load portfolio details. Please check your connection.'
        );
      }
    } catch (err) {
      setError(err.message || 'Unable to load portfolio details.');
    } finally {
      setLoading(false);
      setReady(true);
    }
  }, []);

  useEffect(() => {
    const cProfile = peekCache('/profile');
    const cSettings = peekCache('/settings');
    const cSections = peekCache('/sections');
    const cBlogs = peekCache('/blog');
    if (cProfile) {
      setProfile(cProfile);
      setLoading(false);
      setReady(true);
    }
    if (cSettings) setSettings(cSettings);
    if (cSections) setSections(cSections);
    if (Array.isArray(cBlogs)) setHasBlogs(cBlogs.length > 0);

    fetchInitialData().then(() => {
      if (typeof window === 'undefined') return;
      const warm = () => {
        Promise.allSettled([
          api.getProjects(),
          api.getProjectCategories(),
          api.getExperience(),
          api.getCertificates(),
          api.getApprovedTestimonials(),
          api.getEducation(),
          api.getSkills(),
          api.getCodingProfiles(),
        ]);
      };
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(warm, { timeout: 1500 });
      } else {
        setTimeout(warm, 350);
      }
    });
  }, [fetchInitialData]);

  useEffect(() => {
    if (!settings) return;
    if (settings.favicon?.url) {
      const link = document.getElementById('favicon');
      if (link) link.href = settings.favicon.url;
    }
    if (settings.seo?.metaTitle) {
      document.title = settings.seo.metaTitle;
    }
  }, [settings]);

  const isSectionVisible = (key) => {
    const s = sections.find((sec) => sec.key === key);
    return s ? s.isVisible : true;
  };
  const orderedSections = [...sections].sort((a, b) => a.order - b.order);

  return (
    <SettingsContext.Provider
      value={{
        profile,
        settings,
        sections: orderedSections,
        hasBlogs,
        isSectionVisible,
        ready,
        loading,
        error,
        retry: fetchInitialData,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => useContext(SettingsContext);
