'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { FiArrowLeft, FiCheck, FiLock } from 'react-icons/fi';

function formatCountdown(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [lockedUntil, setLockedUntil] = useState(null);
  const [remainingSec, setRemainingSec] = useState(0);

  const syncServerLockout = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/auth/login', { cache: 'no-store' });
      const json = await res.json();
      const info = json?.data;
      if (info?.locked && info?.retryAfterSec > 0) {
        const until = info.lockedUntil || Date.now() + info.retryAfterSec * 1000;
        setLockedUntil(until);
        setRemainingSec(info.retryAfterSec);
      } else {
        setLockedUntil(null);
        setRemainingSec(0);
      }
    } catch {
      // ignore
    }
  }, []);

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
        syncServerLockout();
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [lockedUntil, syncServerLockout]);

  const isLocked = remainingSec > 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLocked) return;
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        if (json?.retryAfterSec > 0) {
          const until = json.lockedUntil || Date.now() + json.retryAfterSec * 1000;
          setLockedUntil(until);
          setRemainingSec(json.retryAfterSec);
        }
        throw new Error(json?.message || 'Unable to send magic recovery link.');
      }
      setSent(true);
    } catch (err) {
      setError(err?.message || 'Unable to send magic recovery link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-shell flex min-h-screen flex-col items-center justify-center bg-[#F6F4EF] px-6 text-[#22221F]">
      <div className="w-full max-w-md">
        <Link
          href="/admin/login"
          className="mb-6 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#89877F] transition-colors hover:text-[#22221F]"
        >
          <FiArrowLeft size={13} /> Back to Sign In
        </Link>

        <div className="border border-[#DCD9D1] bg-[#E9E5DC]/30 p-8 sm:p-10">
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-[#89877F]">
            Account Recovery
          </p>
          <h1 className="mb-3 font-display text-3xl font-medium tracking-tight text-[#22221F]">
            Forgot Password
          </h1>
          <p className="mb-7 text-sm leading-relaxed text-[#89877F]">
            Enter your admin email address and we&apos;ll send a Supabase magic link to reset your password.
          </p>

          {sent ? (
            <div className="border border-[#DCD9D1] bg-[#F6F4EF] p-5">
              <div className="flex items-center gap-2 text-[#22221F]">
                <FiCheck size={16} />
                <p className="text-sm font-medium">Request submitted</p>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#89877F]">
                If <span className="font-medium text-[#22221F]">{email}</span> is registered as an administrator, a recovery link has been sent.
              </p>
              <Link
                href="/admin/login"
                className="mt-5 inline-block text-xs font-medium uppercase tracking-[0.12em] text-[#22221F] underline underline-offset-4"
              >
                Return to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <label className="label" htmlFor="reset-email">
                Admin Email
              </label>
              <input
                id="reset-email"
                type="email"
                required
                disabled={isLocked}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className="input mb-6 disabled:opacity-60"
              />

              {isLocked ? (
                <div className="mb-4 flex items-center gap-2.5 border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  <FiLock size={14} className="shrink-0" />
                  <span>
                    Too many wrong password attempts. Password reset is locked for{' '}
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
                    ? 'Sending magic link…'
                    : 'Send Magic Link'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
