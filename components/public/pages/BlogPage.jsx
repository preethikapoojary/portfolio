'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FiArrowRight } from 'react-icons/fi';
import { useFetch } from '@/hooks/useFetch';
import api from '@/api/endpoints';
import PageHeader from '@/components/public/common/PageHeader';
import ShareMenu from '@/components/public/common/ShareMenu';
import SortAndShareBar, { sortByCuratedOrDate } from '@/components/public/common/SortAndShareBar';
import { useSettings } from '@/context/SettingsContext';
import { getPageCopy } from '@/utils/pageCopy';

export default function BlogPage() {
  const { settings } = useSettings();
  const copy = getPageCopy(settings, 'blog');
  const { data: posts, loading } = useFetch(() => api.getBlogPosts(), []);
  const [sortBy, setSortBy] = useState('curated');
  const sortedPosts = sortByCuratedOrDate(
    posts,
    sortBy,
    (p) => p.publishedAt || p.createdAt
  );

  return (
    <div className="mx-auto max-w-6xl px-6 pb-20 sm:px-8">
      <PageHeader
        eyebrow={copy.eyebrow}
        title={!loading && posts ? `${copy.title} (${sortedPosts.length})` : copy.title}
        description={copy.description}
      />

      <SortAndShareBar
        id="blog-sort"
        sortBy={sortBy}
        onSortChange={setSortBy}
        sharePath="/blog"
        shareTitle={copy.title || 'My Blogs'}
      />

      {loading ? (
        <p className="py-12 text-sm text-[#89877F]">Loading blogs…</p>
      ) : !sortedPosts.length ? (
        <div className="py-16">
          <p className="font-display text-2xl text-[#22221F]">No blogs published yet.</p>
          <p className="mt-2 text-sm text-[#89877F]">
            Check back later for technical writing and project notes.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#DCD9D1] py-6">
          {sortedPosts.map((post) => (
            <Link
              key={post._id}
              href={`/blog/${post.slug}`}
              className="group grid gap-6 py-8 md:grid-cols-12 md:items-center"
            >
              {post.coverImage?.url && (
                <div className="overflow-hidden border border-[#DCD9D1] bg-[#E9E5DC]/40 md:col-span-3">
                  <img
                    src={post.coverImage.url}
                    alt={post.title}
                    className="aspect-[16/10] w-full object-cover"
                  />
                </div>
              )}

              <div className={post.coverImage?.url ? 'md:col-span-7' : 'md:col-span-10'}>
                <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.16em] text-[#89877F]">
                  {post.category || 'Article'}
                  {post.publishedAt
                    ? ` · ${new Date(post.publishedAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}`
                    : ''}
                  {` · ${post.readMin || 5} min read`}
                </p>
                <h2 className="font-display text-2xl font-medium text-[#22221F] transition-colors group-hover:text-[#85806D] sm:text-3xl">
                  {post.title}
                </h2>
                {post.excerpt && (
                  <p className="mt-2 text-sm leading-relaxed text-[#89877F]">
                    {post.excerpt}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3 md:col-span-2 md:justify-end">
                <span className="editorial-link">
                  Read <FiArrowRight size={13} />
                </span>
                <ShareMenu path={`/blog/${post.slug}`} title={post.title} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
