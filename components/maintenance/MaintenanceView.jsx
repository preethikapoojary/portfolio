'use client';

import { useEffect, useState } from 'react';
import { FiGithub, FiLinkedin, FiMail, FiMoon, FiSun, FiTool } from 'react-icons/fi';

const CONTACT_EMAIL = 'preethikapreethika294@gmail.com';
const GITHUB_URL = 'https://github.com/preethikapoojary';
const LINKEDIN_URL = 'https://www.linkedin.com/in/preethikapoojary/';
const FULL_NAME = 'Preethika Poojary';
const TAGLINE = 'Information Science & Engineering student and aspiring Software Developer.';

export default function MaintenanceView() {
  const [mode, setMode] = useState('light');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('editorial-theme');
      const isDark = saved === 'dark' || document.documentElement.classList.contains('dark');
      setMode(isDark ? 'dark' : 'light');
      document.documentElement.classList.toggle('dark', isDark);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleTheme = () => {
    setMode((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      document.documentElement.classList.toggle('dark', next === 'dark');
      try {
        localStorage.setItem('editorial-theme', next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        toggleTheme();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const startYear = 2026;
  const currentYear = new Date().getFullYear();
  const yearText = currentYear > startYear ? `${startYear}–${currentYear}` : `${startYear}`;

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F4EF] text-[#22221F] transition-colors duration-200">
      {/* Header matching main Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#DCD9D1] bg-[#F6F4EF]/95 backdrop-blur-sm transition-colors duration-200">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6 sm:px-8">
          <span className="font-display text-xl font-semibold tracking-tight text-[#22221F]">
            {FULL_NAME}
          </span>

          <div className="group relative">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                mode === 'dark'
                  ? 'Switch to light theme (Ctrl+Alt+L)'
                  : 'Switch to dark theme (Ctrl+Alt+L)'
              }
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DCD9D1] text-[#89877F] transition-colors hover:border-[#22221F] hover:text-[#22221F]"
            >
              {mode === 'dark' ? <FiSun size={15} /> : <FiMoon size={15} />}
            </button>
            <span
              role="tooltip"
              className="pointer-events-none absolute right-0 top-full mt-2 hidden whitespace-nowrap border border-[#DCD9D1] bg-[#F6F4EF] px-2.5 py-1 text-[11px] font-medium text-[#22221F] opacity-0 shadow-sm transition-opacity duration-150 group-hover:opacity-100 sm:block"
            >
              {mode === 'dark' ? 'Light mode' : 'Dark mode'} · Ctrl+Alt+L
            </span>
          </div>
        </div>
      </header>

      {/* Main Maintenance Content */}
      <main className="flex flex-1 items-center justify-center px-6 py-20 sm:px-8">
        <div className="w-full max-w-2xl border border-[#DCD9D1] bg-[#E9E5DC]/25 px-6 py-12 text-center sm:px-12 sm:py-16">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-[#DCD9D1] bg-[#F6F4EF] text-[#85806D]">
            <FiTool size={20} />
          </div>

          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#85806D]">
            Scheduled Maintenance
          </p>

          <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-[#22221F] sm:text-5xl">
            We&apos;ll be right back.
          </h1>

          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-[#89877F] sm:text-base">
            This website is currently undergoing scheduled maintenance and updates.
            Please check back later — sorry for the inconvenience.
          </p>

          <div className="mx-auto mt-8 h-px w-16 bg-[#DCD9D1]" />

          <p className="mt-8 text-[11px] font-medium uppercase tracking-[0.18em] text-[#89877F]">
            Need to get in touch?
          </p>

          <div className="mt-4 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="inline-flex items-center justify-center gap-2 border border-[#22221F] bg-[#22221F] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.12em] text-[#F6F4EF] transition-colors hover:border-[#85806D] hover:bg-[#85806D]"
            >
              <FiMail size={14} />
              <span>Email</span>
            </a>

            <a
              href={LINKEDIN_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 border border-[#DCD9D1] bg-[#F6F4EF] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.12em] text-[#22221F] transition-colors hover:border-[#22221F]"
            >
              <FiLinkedin size={14} />
              <span>LinkedIn</span>
            </a>

            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 border border-[#DCD9D1] bg-[#F6F4EF] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.12em] text-[#22221F] transition-colors hover:border-[#22221F]"
            >
              <FiGithub size={14} />
              <span>GitHub</span>
            </a>
          </div>

          <p className="mt-5 text-xs text-[#89877F]">
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="underline decoration-[#DCD9D1] underline-offset-4 transition-colors hover:text-[#22221F]"
            >
              {CONTACT_EMAIL}
            </a>
          </p>
        </div>
      </main>

      {/* Footer matching main Footer.jsx */}
      <footer className="border-t border-[#DCD9D1] bg-[#E9E5DC]/50">
        <div className="mx-auto max-w-6xl px-6 py-12 sm:px-8">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <p className="font-display text-xl font-semibold text-[#22221F]">{FULL_NAME}</p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#89877F]">
                {TAGLINE}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#22221F]">
              <a
                href={LINKEDIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-[#85806D]"
              >
                LinkedIn
              </a>
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-[#85806D]"
              >
                GitHub
              </a>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="transition-colors hover:text-[#85806D]"
              >
                Email
              </a>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-[#DCD9D1] pt-6 text-xs text-[#89877F] sm:flex-row sm:items-center">
            <p>© {yearText} {FULL_NAME}. All rights reserved.</p>
            <p>Back soon</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
