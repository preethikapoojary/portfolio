'use client';
import { FiX } from 'react-icons/fi';

export default function Modal({ open = true, title, onClose, children, wide = false }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-[1px] sm:p-4">
      <div className={`max-h-[90dvh] w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} overflow-y-auto border border-[#DCD9D1] bg-[#F6F4EF] p-4 text-[#22221F] shadow-xl sm:p-6`}>
        <div className="mb-4 flex items-center justify-between border-b border-[#DCD9D1] pb-3">
          <h2 className="font-display text-xl font-medium text-[#22221F]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#89877F] transition-colors hover:text-[#22221F]"
            aria-label="Close"
          >
            <FiX size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
