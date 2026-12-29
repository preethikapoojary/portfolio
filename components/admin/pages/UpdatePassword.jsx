'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FiArrowLeft, FiCheck, FiEye, FiEyeOff, FiLock, FiX } from 'react-icons/fi';
import { supabase } from '@/lib/supabase';

function evaluateRules(pwd) {
  const s = String(pwd || '');
  return [
    { key: 'len', label: 'At least 8 characters', ok: s.length >= 8 },
    { key: 'upper', label: 'One uppercase letter (A-Z)', ok: /[A-Z]/.test(s) },
    { key: 'lower', label: 'One lowercase letter (a-z)', ok: /[a-z]/.test(s) },
    { key: 'num', label: 'One number (0-9)', ok: /[0-9]/.test(s) },
    { key: 'sym', label: 'One special character (!@#$%^&*)', ok: /[^A-Za-z0-9]/.test(s) },
  ];
}

export default function UpdatePassword() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [ready, setReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [isRecovery, setIsRecovery] = useState(false);
  const [loading, setLoading] = useState(false);
  const [updated, setUpdated] = useState(false);
  const [error, setError] = useState('');

  const rules = useMemo(() => evaluateRules(password), [password]);
  const allRulesMet = rules.every((r) => r.ok);

  useEffect(() => {
    const checkSession = async (session) => {
      if (!session?.access_token) {
        setHasSession(false);
        setReady(true);
        return;
      }
      try {
        const res = await fetch('/api/admin/auth/update-password', {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setHasSession(false);
        } else {
          setHasSession(true);
          setIsRecovery(Boolean(json?.data?.isRecovery));
        }
      } catch {
        setHasSession(false);
      } finally {
        setReady(true);
      }
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      checkSession(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
        checkSession(session);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isRecovery && !currentPassword) {
      setError('Please enter your current password.');
      return;
    }
    if (!isRecovery && password === currentPassword) {
      setError('New password is the same as your old password.');
      return;
    }
    if (!allRulesMet) {
      const firstMissing = rules.find((r) => !r.ok);
      setError(firstMissing ? `Password requirement missing: ${firstMissing.label}.` : 'Password is too weak.');
      return;
    }
    if (password !== confirmPassword) {
      setError('New password and confirm password do not match.');
      return;
    }

    setLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error('Your session has expired. Please sign in again.');
      }
      const res = await fetch('/api/admin/auth/update-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          currentPassword: isRecovery ? undefined : currentPassword,
          password,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Unable to update password.');
      }
      setUpdated(true);
      setCurrentPassword('');
      setPassword('');
      setConfirmPassword('');
      // Clear local session too (server already revoked all sessions globally)
      try {
        await supabase.auth.signOut({ scope: 'local' });
      } catch {
        // Ignore — server session is already invalidated
      }
      setTimeout(() => {
        router.replace('/admin/login');
      }, 2200);
    } catch (err) {
      setError(err?.message || 'Unable to update password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-shell flex min-h-screen flex-col items-center justify-center bg-[#F6F4EF] px-4 py-10 text-[#22221F] sm:px-6">
      <div className="w-full max-w-md">
        <Link
          href={hasSession ? '/admin' : '/admin/login'}
          className="mb-6 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#89877F] transition-colors hover:text-[#22221F]"
        >
          <FiArrowLeft size={13} /> {hasSession ? 'Back to Dashboard' : 'Back to Sign In'}
        </Link>

        <div className="border border-[#DCD9D1] bg-[#E9E5DC]/30 p-6 sm:p-10">
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[#89877F]">
            <FiLock size={12} /> Security
          </p>
          <h1 className="mb-3 font-display text-3xl font-medium tracking-tight text-[#22221F]">
            Update Password
          </h1>

          {!ready ? (
            <p className="text-sm text-[#89877F]">Checking session…</p>
          ) : updated ? (
            <div className="space-y-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <FiCheck size={20} />
              </div>
              <p className="text-sm text-[#22221F]">
                Password updated successfully! All devices have been signed out for security.
                Redirecting you to sign in with your new password…
              </p>
              <Link
                href="/admin/login"
                className="inline-block text-xs font-medium uppercase tracking-[0.12em] text-[#22221F] underline underline-offset-4"
              >
                Sign In Now
              </Link>
            </div>
          ) : !hasSession ? (
            <div className="space-y-4">
              <p className="text-sm text-[#89877F]">
                Please sign in or open a valid password recovery link to update your password.
              </p>
              <Link href="/admin/login" className="btn-primary inline-block">
                Go to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isRecovery && (
                <div>
                  <label className="label" htmlFor="current-password">
                    Current Password
                  </label>
                  <div className="relative">
                    <input
                      id="current-password"
                      type={showCurrent ? 'text' : 'password'}
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="input pr-10"
                      placeholder="Enter current password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrent((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#89877F] hover:text-[#22221F]"
                      aria-label="Toggle current password visibility"
                    >
                      {showCurrent ? <FiEyeOff size={15} /> : <FiEye size={15} />}
                    </button>
                  </div>
                  <div className="mt-2 flex justify-end">
                    <Link
                      href="/admin/forgot-password"
                      className="text-xs font-medium text-[#89877F] underline underline-offset-4 transition-colors hover:text-[#22221F]"
                    >
                      Forgot password?
                    </Link>
                  </div>
                </div>
              )}

              <div>
                <label className="label" htmlFor="new-password">
                  New Password
                </label>
                <div className="relative">
                  <input
                    id="new-password"
                    type={showNew ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input pr-10"
                    placeholder="Create a strong password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#89877F] hover:text-[#22221F]"
                    aria-label="Toggle new password visibility"
                  >
                    {showNew ? <FiEyeOff size={15} /> : <FiEye size={15} />}
                  </button>
                </div>

                <ul className="mt-3 space-y-1.5 border border-[#DCD9D1] bg-[#F6F4EF] p-3 text-xs">
                  {rules.map((r) => (
                    <li
                      key={r.key}
                      className={`flex items-center gap-2 ${
                        r.ok ? 'text-emerald-700' : 'text-[#89877F]'
                      }`}
                    >
                      {r.ok ? <FiCheck size={12} /> : <FiX size={12} />}
                      <span>{r.label}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <label className="label" htmlFor="confirm-password">
                  Confirm New Password
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="input"
                  placeholder="Re-enter new password"
                />
              </div>

              {error && (
                <p className="border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full py-3 disabled:opacity-60"
              >
                {loading ? 'Updating…' : 'Update Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
