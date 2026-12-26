export function getExperienceCoverMedia(exp) {
  if (exp?.coverImage?.url) return exp.coverImage;
  const att = exp?.attachments?.find((a) => a?.url);
  if (att) return att;
  if (exp?.certificate?.url) return exp.certificate;
  if (exp?.proofFile?.url) return exp.proofFile;
  return null;
}

export function getExperienceCoverUrl(exp) {
  return getExperienceCoverMedia(exp)?.url || '';
}

export function resolveExperienceHref(experienceSlug) {
  const val = String(experienceSlug || '').trim();
  if (!val) return null;
  if (/^https?:\/\//i.test(val) || val.startsWith('/')) return val;
  return `/experience/${val}`;
}

export function isExternalHref(href) {
  return /^https?:\/\//i.test(String(href || '').trim());
}
