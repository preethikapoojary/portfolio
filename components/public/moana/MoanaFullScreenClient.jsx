'use client';

import { useSettings } from '@/context/SettingsContext';
import MoanaChatBox from './MoanaChatBox';

const DEFAULT_SUBTITLE =
  "Ask anything about Preethika Poojary's projects, hackathons, internships, skills, research, or credentials.";

export default function MoanaFullScreenClient() {
  const { settings } = useSettings();
  const subtitle = settings?.seo?.moanaSubtitle || DEFAULT_SUBTITLE;

  return (
    <main id="main-content" className="moana-page-wrapper">
      <div className="moana-page-container">
        <header className="moana-page-header">
          <h1 className="moana-hero-title font-display">
            <span>Moana</span>
            <span aria-hidden="true">✨</span>
          </h1>
          <p className="moana-hero-subtitle">{subtitle}</p>
        </header>

        <div className="moana-fullscreen-card">
          <MoanaChatBox isFullScreen={true} />
        </div>
      </div>
    </main>
  );
}
