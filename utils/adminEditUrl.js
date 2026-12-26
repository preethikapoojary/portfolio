'use client';

export function getEditIdFromUrl() {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  return params.get('edit') || null;
}

export function setEditIdInUrl(id) {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (id) {
    url.searchParams.set('edit', String(id));
  } else {
    url.searchParams.delete('edit');
  }
  window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
}
