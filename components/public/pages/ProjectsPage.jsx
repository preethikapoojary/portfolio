'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FiArrowRight, FiExternalLink, FiGithub } from 'react-icons/fi';
import { useFetch } from '@/hooks/useFetch';
import api from '@/api/endpoints';
import PageHeader from '@/components/public/common/PageHeader';
import ShareMenu from '@/components/public/common/ShareMenu';
import { getCroppedImageStyle } from '@/utils/croppedImage';
import { useSettings } from '@/context/SettingsContext';
import { getPageCopy } from '@/utils/pageCopy';

export default function ProjectsPage() {
  const { settings } = useSettings();
  const copy = getPageCopy(settings, 'projects');
  const { data: projects, loading } = useFetch(() => api.getProjects(), []);
  const [sortBy, setSortBy] = useState('curated');

  const sortedProjects = [...(projects || [])].sort((a, b) => {
    if (sortBy === 'latest') {
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    }
    if (sortBy === 'oldest') {
      return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
    }
    const orderDiff = (a.order ?? 0) - (b.order ?? 0);
    if (orderDiff !== 0) return orderDiff;
    return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
  });

  return (
    <div className="mx-auto max-w-6xl px-6 pb-20 sm:px-8">
      <PageHeader
        eyebrow={copy.eyebrow}
        title={!loading && projects ? `${copy.title} (${sortedProjects.length})` : copy.title}
        description={copy.description}
      />

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCD9D1] py-4">
        <div className="flex items-center gap-2.5">
          <label
            htmlFor="projects-sort"
            className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#89877F]"
          >
            Sort By
          </label>
          <select
            id="projects-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="border border-[#DCD9D1] bg-[#F6F4EF] px-3 py-1.5 text-xs font-medium text-[#22221F] outline-none transition-colors focus:border-[#22221F]"
          >
            <option value="curated">Curated Order</option>
            <option value="latest">Latest</option>
            <option value="oldest">Oldest</option>
          </select>
        </div>

        <ShareMenu path="/projects" title={copy.title || 'Projects'} />
      </div>

      {loading ? (
        <p className="py-12 text-sm text-[#89877F]">Loading projects…</p>
      ) : (
        <div className="divide-y divide-[#DCD9D1]">
          {sortedProjects.map((project, index) => (
            <article
              key={project._id}
              className="grid items-start gap-8 py-12 lg:grid-cols-12 lg:gap-12"
            >
              <div className="hidden lg:col-span-5 lg:block">
                <div
                  className="group/img block overflow-hidden border border-[#DCD9D1] bg-[#E9E5DC]/40"
                >
                  {project.coverImage?.url ? (
                    <img
                      src={project.coverImage.url}
                      alt={project.title}
                      style={getCroppedImageStyle(project.coverImage)}
                      className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover/img:scale-[1.02]"
                    />
                  ) : (
                    <div className="flex aspect-[16/10] items-center justify-center bg-[#E9E5DC] p-6 text-center">
                      <span className="font-display text-2xl text-[#85806D]">
                        {project.title}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="lg:col-span-7">
                <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-[#89877F]">
                  {String(index + 1).padStart(2, '0')} — {project.category || 'Project'}
                </p>

                <Link href={`/projects/${project.slug}`} className="group block">
                  <h2 className="font-display text-3xl font-medium tracking-tight text-[#22221F] transition-colors group-hover:text-[#85806D]">
                    {project.title}
                  </h2>
                </Link>

                <div
                  className="group/img my-4 block overflow-hidden border border-[#DCD9D1] bg-[#E9E5DC]/40 lg:hidden"
                >
                  {project.coverImage?.url ? (
                    <img
                      src={project.coverImage.url}
                      alt={project.title}
                      style={getCroppedImageStyle(project.coverImage)}
                      className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover/img:scale-[1.02]"
                    />
                  ) : (
                    <div className="flex aspect-[16/10] items-center justify-center bg-[#E9E5DC] p-6 text-center">
                      <span className="font-display text-2xl text-[#85806D]">
                        {project.title}
                      </span>
                    </div>
                  )}
                </div>

                {project.shortDescription && (
                  <p className="mt-3 text-sm leading-relaxed text-[#22221F]/85 sm:text-base">
                    {project.shortDescription}
                  </p>
                )}

                {project.technologies?.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-2">
                    {project.technologies.map((tech) => (
                      <span
                        key={tech}
                        className="border border-[#DCD9D1] bg-[#E9E5DC]/45 px-2.5 py-1 text-[11px] font-medium text-[#22221F]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-6 flex flex-wrap items-center gap-6">
                  <Link href={`/projects/${project.slug}`} className="editorial-link">
                    Read Case Study <FiArrowRight size={14} />
                  </Link>

                  {project.githubUrl && (
                    <a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#89877F] hover:text-[#22221F]"
                    >
                      <FiGithub size={14} /> Repository
                    </a>
                  )}

                  {project.liveDemoUrl && (
                    <a
                      href={project.liveDemoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#89877F] hover:text-[#22221F]"
                    >
                      <FiExternalLink size={14} /> Live Demo
                    </a>
                  )}

                  <div className="ml-auto">
                    <ShareMenu path={`/projects/${project.slug}`} title={project.title} />
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
