'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { FiArrowLeft, FiChevronDown, FiChevronUp, FiList } from 'react-icons/fi';
import { useFetch } from '@/hooks/useFetch';
import api from '@/api/endpoints';
import ShareMenu from '@/components/public/common/ShareMenu';

function slugifyHeading(text) {
  return String(text || '')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, 'and')
    .replace(/&[a-z0-9#]+;/gi, '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildContentAndToc(html) {
  if (!html) return { htmlWithIds: '', autoToc: [] };
  const used = new Map();
  const autoToc = [];

  const htmlWithIds = String(html).replace(
    /<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi,
    (full, levelStr, attrs, inner) => {
      const level = Number(levelStr);
      const plainLabel = inner
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .trim();
      if (!plainLabel) return full;

      const existingIdMatch = attrs.match(/\sid=["']([^"']+)["']/i);
      let id = existingIdMatch ? existingIdMatch[1] : slugifyHeading(plainLabel) || `section-${autoToc.length + 1}`;
      const count = used.get(id) || 0;
      used.set(id, count + 1);
      if (!existingIdMatch && count > 0) {
        id = `${id}-${count + 1}`;
      }

      autoToc.push({ id, label: plainLabel, level });
      if (existingIdMatch) return full;
      return `<h${level}${attrs} id="${id}">${inner}</h${level}>`;
    }
  );

  return { htmlWithIds, autoToc };
}

export default function BlogPost() {
  const { slug } = useParams();
  const { data: post, loading } = useFetch(() => api.getBlogPostBySlug(slug), [slug]);
  const [tocOpen, setTocOpen] = useState(true);

  const { htmlWithIds, autoToc } = useMemo(
    () => buildContentAndToc(post?.content || ''),
    [post?.content]
  );

  const manualToc = useMemo(() => {
    if (!Array.isArray(post?.tocItems)) return [];
    return post.tocItems
      .filter((item) => item?.label?.trim())
      .map((item, idx) => {
        const cleanLabel = item.label.trim();
        const rawId = item.id ? String(item.id).replace(/^#/, '').trim() : '';
        const matched = autoToc.find(
          (h) =>
            (rawId && h.id === rawId) ||
            h.label.toLowerCase() === cleanLabel.toLowerCase()
        );
        return {
          id: rawId || matched?.id || slugifyHeading(cleanLabel) || `section-${idx + 1}`,
          label: cleanLabel,
          level: Number(item.level) === 3 ? 3 : 2,
        };
      });
  }, [post?.tocItems, autoToc]);

  const tocEntries = manualToc.length > 0 ? manualToc : autoToc;
  const showToc = post?.showToc !== false && tocEntries.length > 0;

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-20 sm:px-8">
        <p className="text-sm text-[#89877F]">Loading article…</p>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-20 sm:px-8">
        <p className="font-display text-2xl text-[#22221F]">Article not found</p>
        <Link href="/blog" className="editorial-link mt-4">
          <FiArrowLeft size={14} /> Back to Blog
        </Link>
      </div>
    );
  }

  return (
    <article className="mx-auto max-w-3xl px-6 pb-20 pt-12 sm:px-8 sm:pt-16">
      <Link href="/blog" className="editorial-link mb-8">
        <FiArrowLeft size={14} /> All Articles
      </Link>

      <header className="border-b border-[#DCD9D1] pb-8">
        <div className="mb-3 flex items-center justify-between gap-4">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#89877F]">
            {post.category || 'Article'}
            {post.publishedAt
              ? ` · ${new Date(post.publishedAt).toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })}`
              : ''}
            {` · ${post.readMin || 5} min read`}
          </p>
          <ShareMenu title={post.title} />
        </div>

        <h1 className="font-display text-4xl font-medium leading-[1.12] tracking-tight text-[#22221F] sm:text-5xl">
          {post.title}
        </h1>

        {post.excerpt && (
          <p className="mt-4 text-base leading-relaxed text-[#89877F] sm:text-lg">
            {post.excerpt}
          </p>
        )}
      </header>

      {post.coverImage?.url && (
        <div className="my-10 border border-[#DCD9D1] bg-[#E9E5DC]/40 p-2">
          <img
            src={post.coverImage.url}
            alt={post.title}
            className="w-full object-cover"
          />
        </div>
      )}

      {showToc && (
        <nav
          aria-label="Table of Contents"
          className="my-8 border border-[#DCD9D1] bg-[#E9E5DC]/35 p-5"
        >
          <button
            type="button"
            onClick={() => setTocOpen((v) => !v)}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#22221F]">
              <FiList size={14} /> Table of Contents
            </span>
            <span className="text-[#89877F]">
              {tocOpen ? <FiChevronUp size={15} /> : <FiChevronDown size={15} />}
            </span>
          </button>

          {tocOpen && (
            <ol className="mt-4 space-y-2 border-t border-[#DCD9D1] pt-3.5 text-sm">
              {tocEntries.map((entry, idx) => (
                <li
                  key={`${entry.id}-${idx}`}
                  className={entry.level === 3 ? 'pl-4 text-[13px]' : 'font-medium'}
                >
                  <a
                    href={`#${entry.id}`}
                    className="text-[#22221F] transition-colors hover:text-[#2563EB] hover:underline"
                  >
                    {entry.label}
                  </a>
                </li>
              ))}
            </ol>
          )}
        </nav>
      )}

      {htmlWithIds && (
        <div
          className="editorial-prose mt-10 text-base"
          dangerouslySetInnerHTML={{ __html: htmlWithIds }}
        />
      )}
    </article>
  );
}
