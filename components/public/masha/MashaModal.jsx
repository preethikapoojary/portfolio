'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { FiMaximize2, FiX } from 'react-icons/fi';
import { useSettings } from '@/context/SettingsContext';
import MashaChatBox from './MashaChatBox';

const DEFAULT_TAGLINE = 'Portfolio Copilot & Knowledge Navigator';

export default function MashaModal({ isOpen, onClose }) {
  const { settings } = useSettings();
  const tagline = settings?.seo?.mashaTagline || DEFAULT_TAGLINE;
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
    <div className="masha-modal-backdrop">
      <div
        className="masha-modal-content"
        role="dialog"
        aria-modal="true"
        aria-labelledby="masha-modal-title"
      >
        <div className="masha-modal-header">
          <div className="masha-modal-title-group">
            <div className="masha-icon-badge" aria-hidden="true">
              ✨
            </div>
            <div>
              <h2 id="masha-modal-title" className="masha-modal-heading font-display">
                Masha
              </h2>
              <span className="masha-modal-tagline">{tagline}</span>
            </div>
          </div>

          <div className="masha-modal-actions">
            <Link
              href="/masha"
              onClick={onClose}
              className="masha-header-btn"
              aria-label="Open full screen Masha page"
            >
              <FiMaximize2 size={13} />
              <span>Full Screen</span>
            </Link>

            <button
              type="button"
              onClick={onClose}
              className="masha-header-btn"
              aria-label="Close Masha"
            >
              <FiX size={16} />
            </button>
          </div>
        </div>

        <div className="masha-modal-body">
          <MashaChatBox />
        </div>

        <div className="masha-modal-footer">
          <span className="masha-meta-label">
            <span className="masha-live-dot" aria-hidden="true" />
            Grounded on portfolio data
          </span>
          <span className="masha-esc-hint">
            Press <kbd>Esc</kbd> or click <kbd>&times;</kbd> to close
          </span>
        </div>
      </div>
    </div>
  );
}
