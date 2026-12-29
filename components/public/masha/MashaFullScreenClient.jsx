'use client';

import { useSettings } from '@/context/SettingsContext';
import MashaChatBox from './MashaChatBox';

const DEFAULT_SUBTITLE =
  "Ask anything about Preethika Poojary's projects, hackathons, internships, skills, research, or credentials.";

export default function MashaFullScreenClient() {
  const { settings } = useSettings();
  const subtitle = settings?.seo?.mashaSubtitle || DEFAULT_SUBTITLE;

  return (
    <main id="main-content" className="masha-page-wrapper">
      <div className="masha-page-container">
        <header className="masha-page-header">
          <h1 className="masha-hero-title font-display">
            <span>Masha</span>
            <span aria-hidden="true">✨</span>
          </h1>
          <p className="masha-hero-subtitle">{subtitle}</p>
        </header>

        <div className="masha-fullscreen-card">
          <MashaChatBox isFullScreen={true} />
        </div>
      </div>
    </main>
  );
}
