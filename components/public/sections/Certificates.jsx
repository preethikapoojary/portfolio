'use client';

import Link from 'next/link';
import { FiArrowRight, FiCamera, FiExternalLink } from 'react-icons/fi';
import { useFetch } from '@/hooks/useFetch';
import api from '@/api/endpoints';
import { isExternalHref, resolveExperienceHref } from '@/utils/experience';
import ShareMenu from '@/components/public/common/ShareMenu';
import { downloadCertificatePdf } from '@/utils/downloadCertificatePdf';
import { useSettings } from '@/context/SettingsContext';
import { getHomeCopy } from '@/utils/pageCopy';

export default function Certificates() {
  const { settings } = useSettings();
  const copy = getHomeCopy(settings, 'certificates');
  const { data: items, loading } = useFetch(api.getCertificates, []);

  if (loading || !items?.length) return null;

  const hasHomeOrder = items.some((c) => c.homeOrder !== null && c.homeOrder !== undefined);
  const previewItems = hasHomeOrder
    ? [...items]
        .filter((c) => c.homeOrder !== null && c.homeOrder !== undefined)
        .sort((a, b) => a.homeOrder - b.homeOrder)
        .slice(0, 6)
    : items.slice(0, 3);

  const handleDownload = async (cert) => {
    if (!cert.image?.url) return;
    await downloadCertificatePdf(cert.image.url, cert.title);
  };

  return (
    <section
      id="certificates"
      className="flex flex-col justify-center border-t border-[#DCD9D1] bg-[#E9E5DC]/35 py-16 lg:min-h-[calc(100vh-4rem)] lg:py-20"
    >
      <div className="mx-auto w-full max-w-6xl px-6 sm:px-8">
        <div className="mb-10 border-b border-[#DCD9D1] pb-6 text-center">
          <h2 className="font-display text-4xl font-medium tracking-tight text-[#22221F] sm:text-5xl">
            {copy.title}
          </h2>
          <p className="mt-2.5 text-sm text-[#89877F] sm:text-base">
            {copy.subtitle}
          </p>
        </div>

        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {previewItems.map((cert) => {
            const certPath = `/certificates/${cert.slug || cert._id}`;
            const photoCount = Array.isArray(cert.eventPhotos) ? cert.eventPhotos.length : 0;
            return (
              <article key={cert._id} className="flex flex-col border border-[#DCD9D1] bg-[#F6F4EF] p-5">
                {cert.image?.url && (
                  <div className="group/img mb-4 block overflow-hidden border border-[#DCD9D1] bg-[#E9E5DC]/25 p-2">
                    <img
                      src={cert.image.url}
                      alt={cert.title}
                      className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover/img:scale-[1.02]"
                    />
                  </div>
                )}

                <Link
                  href={certPath}
                  className="font-display text-xl font-medium leading-snug text-[#22221F] transition-colors hover:text-[#85806D]"
                >
                  {cert.title}
                </Link>

                <div className="mt-2 flex items-start justify-between gap-3">
                  <div className="min-w-0 text-sm text-[#89877F]">
                    {cert.issuer && <p>{cert.issuer}</p>}
                    {cert.issueDate && (
                      <p className="mt-1 text-xs">
                        {new Date(cert.issueDate).toLocaleDateString('en-US', {
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    )}
                  </div>
                  <div className="shrink-0">
                    <ShareMenu
                      path={certPath}
                      title={cert.title}
                      onDownload={cert.image?.url ? () => handleDownload(cert) : undefined}
                      downloadLabel="Download PDF"
                    />
                  </div>
                </div>

                {photoCount > 0 && (
                  <div className="mt-3 flex justify-center">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCD9D1] bg-[#E9E5DC]/45 px-3 py-1 text-xs font-medium text-[#22221F]">
                      <FiCamera size={12} className="text-[#85806D]" />
                      {photoCount} Event {photoCount === 1 ? 'Photo' : 'Photos'}
                    </span>
                  </div>
                )}

                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
                  <Link href={certPath} className="editorial-link text-xs">
                    View Certificate <FiArrowRight size={13} />
                  </Link>

                  <div className="flex flex-wrap items-center gap-3">
                    {resolveExperienceHref(cert.experienceSlug) &&
                      (isExternalHref(resolveExperienceHref(cert.experienceSlug)) ? (
                        <a
                          href={resolveExperienceHref(cert.experienceSlug)}
                          target="_blank"
                          rel="noreferrer"
                          className="editorial-link text-xs"
                        >
                          View Experience <FiExternalLink size={12} />
                        </a>
                      ) : (
                        <Link
                          href={resolveExperienceHref(cert.experienceSlug)}
                          className="editorial-link text-xs"
                        >
                          View Experience <FiArrowRight size={13} />
                        </Link>
                      ))}
                    {cert.credentialUrl && (
                      <a
                        href={cert.credentialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#22221F] hover:text-[#85806D]"
                      >
                        Verify <FiExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-12 text-center">
          <Link href="/certificates" className="editorial-link text-base">
            View All Certificates <FiArrowRight size={15} />
          </Link>
        </div>
      </div>
    </section>
  );
}
