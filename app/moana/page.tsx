import type { Metadata } from 'next';
import MoanaChatBox from '@/components/public/moana/MoanaChatBox';

export const metadata: Metadata = {
  title: 'Moana — Portfolio Copilot | Preethika Poojary',
  description:
    "Your intelligent portfolio copilot to explore Preethika Poojary's AI/ML projects, hackathons, internships, skills, and verified credentials.",
};

export default function MoanaFullScreenPage() {
  return (
    <main id="main-content" className="moana-page-wrapper">
      <div className="moana-page-container">
        <header className="moana-page-header">
          <h1 className="moana-hero-title">
            <span>Moana</span>
            <span aria-hidden="true">✨</span>
          </h1>
          <p className="moana-hero-subtitle">
            Ask anything about Preethika Poojary&apos;s projects, hackathons, internships, skills, research, or credentials.
          </p>
        </header>

        <div className="moana-fullscreen-card">
          <MoanaChatBox isFullScreen={true} />
        </div>
      </div>
    </main>
  );
}
