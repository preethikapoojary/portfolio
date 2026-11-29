import { getServiceSupabase } from "@/lib/adminAuth";

export const MAX_WRONG_PASSWORD_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 2 * 60 * 1000; // 2 minutes
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000; // reset stale partial counts after 15 mins

type LockEntry = {
  attempts: number;
  firstAttemptAt: number;
  lockedUntil: number | null;
};

type LockStore = Record<string, LockEntry>;

function pruneStore(store: LockStore, now: number): LockStore {
  const next: LockStore = {};
  for (const [k, entry] of Object.entries(store || {})) {
    if (!entry || typeof entry !== "object") continue;
    if (entry.lockedUntil && entry.lockedUntil > now) {
      next[k] = entry;
    } else if (!entry.lockedUntil && now - (entry.firstAttemptAt || 0) < ATTEMPT_WINDOW_MS) {
      next[k] = entry;
    }
  }
  return next;
}

async function readStore(): Promise<{ settingsId: string | null; seo: any; store: LockStore }> {
  const supabase = getServiceSupabase();
  const { data } = await supabase
    .from("site_settings")
    .select("id, seo")
    .limit(1)
    .maybeSingle();

  const raw = data?.seo?.loginLockout;
  const store = raw && typeof raw === "object" ? pruneStore(raw, Date.now()) : {};
  return {
    settingsId: data?.id || null,
    seo: data?.seo || {},
    store,
  };
}

async function writeStore(settingsId: string | null, seo: any, store: LockStore) {
  if (!settingsId) return;
  const supabase = getServiceSupabase();
  await supabase
    .from("site_settings")
    .update({
      seo: {
        ...(seo || {}),
        loginLockout: store,
      },
    })
    .eq("id", settingsId);
}

function keysFor(ip: string, email?: string) {
  const keys = [`ip:${ip || "unknown"}`];
  const cleanEmail = String(email || "").trim().toLowerCase();
  if (cleanEmail) keys.push(`email:${cleanEmail}`);
  return keys;
}

function summarize(store: LockStore, keys: string[], now: number) {
  let maxAttempts = 0;
  let maxLockedUntil = 0;

  for (const k of keys) {
    const entry = store[k];
    if (!entry) continue;
    if (entry.lockedUntil && entry.lockedUntil > now) {
      maxLockedUntil = Math.max(maxLockedUntil, entry.lockedUntil);
      maxAttempts = MAX_WRONG_PASSWORD_ATTEMPTS;
    } else if (!entry.lockedUntil && now - (entry.firstAttemptAt || 0) < ATTEMPT_WINDOW_MS) {
      maxAttempts = Math.max(maxAttempts, entry.attempts || 0);
    }
  }

  const locked = maxLockedUntil > now;
  const retryAfterSec = locked ? Math.max(1, Math.ceil((maxLockedUntil - now) / 1000)) : 0;
  const attemptsRemaining = locked
    ? 0
    : Math.max(0, MAX_WRONG_PASSWORD_ATTEMPTS - maxAttempts);

  return {
    locked,
    retryAfterSec,
    lockedUntil: locked ? maxLockedUntil : null,
    attempts: maxAttempts,
    attemptsRemaining,
  };
}

export async function getLoginLockoutStatus(ip: string, email?: string) {
  try {
    const { store } = await readStore();
    return summarize(store, keysFor(ip, email), Date.now());
  } catch {
    return {
      locked: false,
      retryAfterSec: 0,
      lockedUntil: null,
      attempts: 0,
      attemptsRemaining: MAX_WRONG_PASSWORD_ATTEMPTS,
    };
  }
}

export async function recordFailedLoginAttempt(ip: string, email?: string) {
  try {
    const now = Date.now();
    const { settingsId, seo, store } = await readStore();
    const keys = keysFor(ip, email);

    for (const k of keys) {
      const existing = store[k];
      if (existing?.lockedUntil && existing.lockedUntil > now) {
        continue;
      }
      const nextAttempts = (existing?.attempts || 0) + 1;
      const lockedUntil =
        nextAttempts >= MAX_WRONG_PASSWORD_ATTEMPTS ? now + LOCKOUT_DURATION_MS : null;
      store[k] = {
        attempts: nextAttempts,
        firstAttemptAt: existing?.firstAttemptAt || now,
        lockedUntil,
      };
    }

    await writeStore(settingsId, seo, store);
    return summarize(store, keys, now);
  } catch {
    return {
      locked: false,
      retryAfterSec: 0,
      lockedUntil: null,
      attempts: 1,
      attemptsRemaining: MAX_WRONG_PASSWORD_ATTEMPTS - 1,
    };
  }
}

export async function clearLoginLockout(ip: string, email?: string) {
  try {
    const { settingsId, seo, store } = await readStore();
    for (const k of keysFor(ip, email)) {
      delete store[k];
    }
    await writeStore(settingsId, seo, store);
  } catch {
    // non-fatal
  }
}
