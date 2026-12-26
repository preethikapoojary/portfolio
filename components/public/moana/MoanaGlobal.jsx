'use client';

import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import MoanaModal from './MoanaModal';

export default function MoanaGlobal() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const isAdmin = pathname?.startsWith('/admin');
  const isDedicatedPage = pathname === '/moana';

  useEffect(() => {
    if (isAdmin || isDedicatedPage) return;
    router.prefetch('/moana');
  }, [router, isAdmin, isDedicatedPage]);

  useEffect(() => {
    if (isAdmin || isDedicatedPage) return;

    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (typeof window !== 'undefined' && window.innerWidth <= 768) {
          router.push('/moana');
        } else {
          setIsOpen((prev) => !prev);
        }
      }
    };

    const handleCustomOpen = () => {
      if (typeof window !== 'undefined' && window.innerWidth <= 768) {
        router.push('/moana');
      } else {
        setIsOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('open-moana', handleCustomOpen);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('open-moana', handleCustomOpen);
    };
  }, [router, isAdmin, isDedicatedPage]);

  if (isAdmin || isDedicatedPage) {
    return null;
  }

  const handleTriggerClick = () => {
    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
      router.push('/moana');
    } else {
      setIsOpen(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleTriggerClick}
        className="moana-floating-trigger"
        aria-label="Ask Moana (Ctrl+K)"
        title="Ask Moana (Ctrl+K)"
      >
        <div className="moana-trigger-icon" aria-hidden="true">
          ✨
        </div>
        <div className="moana-trigger-expanded">
          <span className="moana-trigger-text">Ask Moana</span>
          <span className="moana-trigger-badge">
            <kbd>Ctrl</kbd> <kbd>K</kbd>
          </span>
        </div>
      </button>

      <MoanaModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
