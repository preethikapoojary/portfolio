import axiosClient from './axiosClient';

const unwrap = (promise) => promise.then((res) => res.data.data);

const memoryCache = new Map();
const inFlight = new Map();
const FRESH_TTL_MS = 60 * 1000;
const STALE_TTL_MS = 5 * 60 * 1000;
const STORAGE_PREFIX = 'pf_swr_v1:';

function makeCacheKey(url, params) {
  if (!params || Object.keys(params).length === 0) return url;
  const sorted = Object.keys(params)
    .sort()
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return sorted ? `${url}?${sorted}` : url;
}

function readStorage(key) {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(`${STORAGE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.ts !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(key, data) {
  const entry = { data, ts: Date.now() };
  memoryCache.set(key, entry);
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(entry));
    } catch {
      // Ignore quota errors
    }
  }
}

function seedDetailEntries(listUrl, items) {
  if (!Array.isArray(items)) return;
  const slugRoutes = ['/projects', '/experience', '/certificates', '/blog', '/testimonials'];
  if (!slugRoutes.includes(listUrl)) return;
  items.forEach((item) => {
    if (item?.slug) {
      writeCache(`${listUrl}/${item.slug}`, item);
    }
  });
}

function fetchAndCache(key, url, params) {
  if (inFlight.has(key)) return inFlight.get(key);
  const req = unwrap(axiosClient.get(url, params ? { params } : undefined))
    .then((data) => {
      writeCache(key, data);
      if (!params) seedDetailEntries(url, data);
      return data;
    })
    .finally(() => {
      inFlight.delete(key);
    });
  inFlight.set(key, req);
  return req;
}

export function peekCache(url, params) {
  const key = makeCacheKey(url, params);
  const mem = memoryCache.get(key);
  if (mem && Date.now() - mem.ts < STALE_TTL_MS) return mem.data;
  const stored = readStorage(key);
  if (stored && Date.now() - stored.ts < STALE_TTL_MS) {
    memoryCache.set(key, stored);
    return stored.data;
  }
  return null;
}

function cachedGet(url, params) {
  const key = makeCacheKey(url, params);
  const mem = memoryCache.get(key) || readStorage(key);
  if (mem) {
    memoryCache.set(key, mem);
    const age = Date.now() - mem.ts;
    if (age < FRESH_TTL_MS) {
      return Promise.resolve(mem.data);
    }
    if (age < STALE_TTL_MS) {
      fetchAndCache(key, url, params).catch(() => {});
      return Promise.resolve(mem.data);
    }
  }
  return fetchAndCache(key, url, params);
}

export const api = {
  getProfile: () => cachedGet('/profile'),
  getSettings: () => cachedGet('/settings'),
  getSections: () => cachedGet('/sections'),

  getEducation: () => cachedGet('/education'),
  getSkills: () => cachedGet('/skills'),
  getProjects: (params) => cachedGet('/projects', params),
  getProjectCategories: () => cachedGet('/project-categories'),
  getProjectBySlug: (slug) => cachedGet(`/projects/${slug}`),
  getExperience: () => cachedGet('/experience'),
  getExperienceBySlug: (slug) => cachedGet(`/experience/${slug}`),
  getCertificates: () => cachedGet('/certificates'),
  getCertificateBySlug: (slug) => cachedGet(`/certificates/${slug}`),
  getAchievements: () => cachedGet('/achievements'),
  getGallery: (params) => cachedGet('/gallery', params),
  getBlogPosts: (params) => cachedGet('/blog', params),
  getBlogPostBySlug: (slug) => cachedGet(`/blog/${slug}`),
  getApprovedTestimonials: () => cachedGet('/testimonials'),
  getTestimonialBySlug: (slug) => cachedGet(`/testimonials/${slug}`),
  getCodingProfiles: () => cachedGet('/coding-profiles'),
  getGithub: () => cachedGet('/github'),

  downloadResumeUrl: () => `${axiosClient.defaults.baseURL}/resume/download`,

  submitContactMessage: (payload) => unwrap(axiosClient.post('/contact', payload)),
  submitTestimonial: (payload) => unwrap(axiosClient.post('/testimonials', payload)),
  uploadTestimonialAvatar: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return axiosClient
      .post('/testimonials/upload', formData)
      .then((res) => res.data.data);
  },
};

export default api;
