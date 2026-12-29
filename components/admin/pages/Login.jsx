'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';
import { Turnstile } from '@marsidev/react-turnstile';
import { FiArrowLeft, FiLock, FiMoon, FiSun } from 'react-icons/fi';
import { useAuth } from '@/context/AdminAuthContext';
import { useTheme } from '@/context/ThemeContext';
import { supabase } from '@/lib/supabase';

const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

function formatCountdown(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

export default function Login() {
  const { login, isAuthenticated, loading: authLoading } = useAuth();
  const { mode, toggle } = useTheme();
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [lockedUntil, setLockedUntil] = useState(null);
  const [remainingSec, setRemainingSec] = useState(0);
  const [turnstileToken, setTurnstileToken] = useState('');
  const turnstileRef = useRef(null);

  const syncServerLockout = useCallback(async (emailValue = '') => {
    try {
      const q = emailValue ? `?email=${encodeURIComponent(emailValue.trim())}` : '';
      const res = await fetch(`/api/admin/auth/login${q}`, { cache: 'no-store' });
      const json = await res.json();
      const info = json?.data;
      if (info?.locked && info?.retryAfterSec > 0) {
        const until = info.lockedUntil || Date.now() + info.retryAfterSec * 1000;
        setLockedUntil(until);
        setRemainingSec(info.retryAfterSec);
        setError(
          `Too many wrong password attempts. Please wait ${formatCountdown(info.retryAfterSec)} before trying again.`
        );
      } else {
        setLockedUntil(null);
        setRemainingSec(0);
      }
    } catch {
      // ignore network errors on status check
    }
  }, []);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      router.replace('/admin');
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    syncServerLockout();
  }, [syncServerLockout]);

  useEffect(() => {
    if (!lockedUntil) return undefined;
    const tick = () => {
      const sec = Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000));
      setRemainingSec(sec);
      if (sec <= 0) {
        setLockedUntil(null);
        setError('');
        syncServerLockout(form.email);
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [lockedUntil, form.email, syncServerLockout]);

  const isLocked = remainingSec > 0;

  const submit = async (e) => {
    e.preventDefault();
    if (isLocked) return;
    setError('');
    if (turnstileSiteKey && !turnstileToken) {
      setError('Security verification in progress. Please wait a moment and try again.');
      turnstileRef.current?.execute?.();
      return;
    }
    setLoading(true);
    try {
      await login(form.email, form.password, turnstileToken);
      router.replace('/admin');
    } catch (err) {
      if (err?.retryAfterSec > 0) {
        const until = err.lockedUntil || Date.now() + err.retryAfterSec * 1000;
        setLockedUntil(until);
        setRemainingSec(err.retryAfterSec);
      }
      setError(err?.message || 'Invalid email or password.');
      setTurnstileToken('');
      turnstileRef.current?.reset?.();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-shell flex min-h-screen flex-col items-center justify-center bg-[#F6F4EF] px-6 text-[#22221F]">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="font-display text-xl font-medium tracking-tight text-[#22221F] transition-colors hover:text-[#85806D]"
          >
            Preethika Poojary
          </Link>

          <div className="group relative">
            <button
              type="button"
              onClick={toggle}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCD9D1] text-[#89877F] transition-colors hover:border-[#22221F] hover:text-[#22221F]"
              aria-label={mode === 'dark' ? 'Switch to light theme (Ctrl+Alt+L)' : 'Switch to dark theme (Ctrl+Alt+L)'}
            >
              {mode === 'dark' ? <FiSun size={15} /> : <FiMoon size={15} />}
            </button>
            <span
              role="tooltip"
              className="pointer-events-none absolute right-0 top-full z-50 mt-2 whitespace-nowrap border border-[#DCD9D1] bg-[#F6F4EF] px-2.5 py-1 text-[11px] font-medium text-[#22221F] opacity-0 shadow-sm transition-opacity duration-150 group-hover:opacity-100"
            >
              {mode === 'dark' ? 'Light mode' : 'Dark mode'} · Ctrl+Alt+L
            </span>
          </div>
        </div>

        <form onSubmit={submit} className="border border-[#DCD9D1] bg-[#E9E5DC]/30 p-8 sm:p-10">
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-[#89877F]">
            Portfolio Administration
          </p>
          <h1 className="mb-8 font-display text-3xl font-medium tracking-tight text-[#22221F]">
            Sign In
          </h1>

          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            disabled={isLocked}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            onBlur={() => syncServerLockout(form.email)}
            className="input mb-5 disabled:opacity-60"
          />

          <div className="mb-1.5 flex items-center justify-between">
            <label className="label !mb-0" htmlFor="password">
              Password
            </label>
            <Link
              href="/admin/forgot-password"
              className="text-xs font-medium text-[#89877F] underline decoration-[#DCD9D1] underline-offset-4 transition-colors hover:text-[#22221F]"
            >
              Forgot password?
            </Link>
          </div>
          <input
            id="password"
            type="password"
            required
            disabled={isLocked}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="input mb-6 disabled:opacity-60"
          />

          {turnstileSiteKey && (
            <div className="mb-4 flex justify-center">
              <Turnstile
                ref={turnstileRef}
                siteKey={turnstileSiteKey}
                options={{
                  appearance: 'always',
                  theme: mode === 'dark' ? 'dark' : 'light',
                }}
                onSuccess={(token) => setTurnstileToken(token)}
                onExpire={() => setTurnstileToken('')}
                onError={() => setTurnstileToken('')}
              />
            </div>
          )}

          {isLocked ? (
            <div className="mb-4 flex items-center gap-2.5 border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              <FiLock size={14} className="shrink-0" />
              <span>
                Too many wrong password attempts. Try again in{' '}
                <strong className="font-mono">{formatCountdown(remainingSec)}</strong>.
              </span>
            </div>
          ) : (
            error && <p className="mb-4 text-xs text-red-700">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading || isLocked}
            className="btn-primary w-full py-3 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLocked
              ? `Locked (${formatCountdown(remainingSec)})`
              : loading
                ? 'Signing in…'
                : 'Sign In'}
          </button>

          {googleClientId && !isLocked && (
            <div className="mt-4">
              <div className="my-3 flex items-center gap-3 text-[11px] uppercase tracking-[0.16em] text-[#89877F]">
                <span className="h-px flex-1 bg-[#DCD9D1]" />
                <span>or</span>
                <span className="h-px flex-1 bg-[#DCD9D1]" />
              </div>
              <div className="flex justify-center">
                <GoogleOAuthProvider clientId={googleClientId}>
                  <GoogleLogin
                    onSuccess={async (credentialResponse) => {
                      setError('');
                      setLoading(true);
                      try {
                        const res = await fetch('/api/admin/auth/google', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            credential: credentialResponse?.credential,
                            turnstileToken,
                          }),
                        });
                        const json = await res.json();
                        if (!res.ok || !json?.success || !json?.data?.session) {
                          setError(json?.message || 'Google Sign-In failed');
                          return;
                        }
                        await supabase.auth.setSession({
                          access_token: json.data.session.access_token,
                          refresh_token: json.data.session.refresh_token,
                        });
                        router.replace('/admin');
                      } catch {
                        setError('Google Sign-In failed. Please try again.');
                      } finally {
                        setLoading(false);
                      }
                    }}
                    onError={() => setError('Google Sign-In failed. Please try again.')}
                    theme={mode === 'dark' ? 'filled_black' : 'outline'}
                    size="large"
                    text="signin_with"
                  />
                </GoogleOAuthProvider>
              </div>
            </div>
          )}

          <div className="mt-6 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#89877F] transition-colors hover:text-[#22221F]"
            >
              <FiArrowLeft size={13} /> Back to Portfolio
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
