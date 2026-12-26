export const EMAIL_RE = /^[^\s@<>'"]+@[^\s@<>'"]+\.[^\s@<>'"]{2,}$/;
export const LINKEDIN_PROFILE_RE = /^https:\/\/(www\.)?linkedin\.com\/in\/[^/\s<>'"]+\/?(\?[^\s<>'"]*)?$/i;
export const GITHUB_PROFILE_RE = /^https:\/\/(www\.)?github\.com\/[^/\s<>'"]+\/?(\?[^\s<>'"]*)?$/i;
export const PORTFOLIO_URL_RE = /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+([/:?#][^\s<>'"]*)?$/i;

const UNSAFE_SCRIPT_RE =
  /(<\s*\/?\s*(script|iframe|object|embed|svg|style|link|meta|base)\b|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|on[a-z]+\s*=|\0)/i;

export function containsUnsafeScript(value) {
  if (value === null || value === undefined) return false;
  return UNSAFE_SCRIPT_RE.test(String(value));
}

export function sanitizePlainText(value, maxLength = 2000) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/\0/g, '')
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, '')
    .trim()
    .slice(0, maxLength);
}

export function isValidLinkedInUrl(url) {
  const val = String(url || '').trim();
  return LINKEDIN_PROFILE_RE.test(val) && !containsUnsafeScript(val);
}

export function isValidGitHubUrl(url) {
  const val = String(url || '').trim();
  return GITHUB_PROFILE_RE.test(val) && !containsUnsafeScript(val);
}

export function isValidPortfolioUrl(url) {
  const val = String(url || '').trim();
  return PORTFOLIO_URL_RE.test(val) && !containsUnsafeScript(val);
}

export function isSafeMediaUrl(url) {
  if (!url) return true;
  const val = String(url).trim();
  if (!val || containsUnsafeScript(val) || /[<>"'\s]/.test(val)) return false;
  return val.startsWith('/assets/') || /^https:\/\/[^\s<>'"]+$/i.test(val);
}
