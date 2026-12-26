'use client';
import { useEffect } from 'react';
import { FiArrowLeft, FiX } from 'react-icons/fi';

export default function AdminDrawer({
  isOpen = true,
  onClose,
  title,
  children,
}) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#F6F4EF] text-[#22221F]">
      {/* Sticky Top Header */}
      <div className="sticky top-0 z-10 border-b border-[#DCD9D1] bg-[#F6F4EF]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3.5 sm:px-8 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex shrink-0 items-center gap-1.5 border border-[#DCD9D1] px-3 py-1.5 text-xs font-medium uppercase tracking-[0.12em] text-[#89877F] transition-colors hover:border-[#22221F] hover:text-[#22221F]"
            >
              <FiArrowLeft size={14} /> Back
            </button>
            <h2 className="truncate font-display text-lg font-medium text-ink sm:text-2xl">
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="shrink-0 p-1.5 text-muted transition-colors hover:bg-[#E9E5DC]/50 hover:text-ink"
            aria-label="Close"
          >
            <FiX size={18} />
          </button>
        </div>
      </div>

      {/* Full-Page Centered Editor Workspace */}
      <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-8 sm:py-8">
        <div className="border border-[#DCD9D1] bg-[#E9E5DC]/20 p-5 sm:p-8">
          {children}
        </div>
      </div>
    </div>
  );
}
