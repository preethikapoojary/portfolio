'use client';

import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import MashaModal from './MashaModal';

export default function MashaGlobal() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const isAdmin = pathname?.startsWith('/admin');
  const isDedicatedPage = pathname === '/masha';

  useEffect(() => {
    if (isAdmin || isDedicatedPage) return;
    router.prefetch('/masha');
  }, [router, isAdmin, isDedicatedPage]);

  useEffect(() => {
    if (isAdmin || isDedicatedPage) return;

    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (typeof window !== 'undefined' && window.innerWidth <= 768) {
          router.push('/masha');
        } else {
          setIsOpen((prev) => !prev);
        }
      }
    };

    const handleCustomOpen = () => {
      if (typeof window !== 'undefined' && window.innerWidth <= 768) {
        router.push('/masha');
      } else {
        setIsOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('open-masha', handleCustomOpen);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('open-masha', handleCustomOpen);
    };
  }, [router, isAdmin, isDedicatedPage]);

  if (isAdmin || isDedicatedPage) {
    return null;
  }

  const handleTriggerClick = () => {
    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
      router.push('/masha');
    } else {
      setIsOpen(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleTriggerClick}
        className="masha-floating-trigger"
        aria-label="Ask Masha (Ctrl+K)"
        title="Ask Masha (Ctrl+K)"
      >
        <div className="masha-trigger-icon" aria-hidden="true">
          ✨
        </div>
        <div className="masha-trigger-expanded">
          <span className="masha-trigger-text">Ask Masha</span>
          <span className="masha-trigger-badge">
            <kbd>Ctrl</kbd> <kbd>K</kbd>
          </span>
        </div>
      </button>

      <MashaModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
