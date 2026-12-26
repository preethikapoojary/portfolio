'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { FiMaximize2, FiX } from 'react-icons/fi';
import { useSettings } from '@/context/SettingsContext';
import MoanaChatBox from './MoanaChatBox';

const DEFAULT_TAGLINE = 'Portfolio Copilot & Knowledge Navigator';

export default function MoanaModal({ isOpen, onClose }) {
  const { settings } = useSettings();
  const tagline = settings?.seo?.moanaTagline || DEFAULT_TAGLINE;
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="moana-modal-backdrop">
      <div
        className="moana-modal-content"
        role="dialog"
        aria-modal="true"
        aria-labelledby="moana-modal-title"
      >
        <div className="moana-modal-header">
          <div className="moana-modal-title-group">
            <div className="moana-icon-badge" aria-hidden="true">
              ✨
            </div>
            <div>
              <h2 id="moana-modal-title" className="moana-modal-heading font-display">
                Moana
              </h2>
              <span className="moana-modal-tagline">{tagline}</span>
            </div>
          </div>

          <div className="moana-modal-actions">
            <Link
              href="/moana"
              onClick={onClose}
              className="moana-header-btn"
              aria-label="Open full screen Moana page"
            >
              <FiMaximize2 size={13} />
              <span>Full Screen</span>
            </Link>

            <button
              type="button"
              onClick={onClose}
              className="moana-header-btn"
              aria-label="Close Moana"
            >
              <FiX size={16} />
            </button>
          </div>
        </div>

        <div className="moana-modal-body">
          <MoanaChatBox />
        </div>

        <div className="moana-modal-footer">
          <span className="moana-meta-label">
            <span className="moana-live-dot" aria-hidden="true" />
            Grounded on portfolio data
          </span>
          <span className="moana-esc-hint">
            Press <kbd>Esc</kbd> or click <kbd>&times;</kbd> to close
          </span>
        </div>
      </div>
    </div>
  );
}
