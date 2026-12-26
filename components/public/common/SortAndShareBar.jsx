'use client';

import ShareMenu from '@/components/public/common/ShareMenu';

export function sortByCuratedOrDate(items, sortBy, getDate = (item) => item?.createdAt) {
  return [...(items || [])].sort((a, b) => {
    if (sortBy === 'latest') {
      return new Date(getDate(b) || 0).getTime() - new Date(getDate(a) || 0).getTime();
    }
    if (sortBy === 'oldest') {
      return new Date(getDate(a) || 0).getTime() - new Date(getDate(b) || 0).getTime();
    }
    const orderDiff = (a?.order ?? 0) - (b?.order ?? 0);
    if (orderDiff !== 0) return orderDiff;
    return new Date(getDate(b) || 0).getTime() - new Date(getDate(a) || 0).getTime();
  });
}

export default function SortAndShareBar({
  id = 'page-sort',
  sortBy,
  onSortChange,
  sharePath,
  shareTitle,
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCD9D1] py-4">
      <div className="flex items-center gap-2.5">
        <label
          htmlFor={id}
          className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#89877F]"
        >
          Sort By
        </label>
        <select
          id={id}
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value)}
          className="border border-[#DCD9D1] bg-[#F6F4EF] px-3 py-1.5 text-xs font-medium text-[#22221F] outline-none transition-colors focus:border-[#22221F]"
        >
          <option value="curated">Curated Order</option>
          <option value="latest">Latest</option>
          <option value="oldest">Oldest</option>
        </select>
      </div>

      <ShareMenu path={sharePath} title={shareTitle} />
    </div>
  );
}
