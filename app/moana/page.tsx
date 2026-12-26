import type { Metadata } from 'next';
import MoanaFullScreenClient from '@/components/public/moana/MoanaFullScreenClient';

export const metadata: Metadata = {
  title: 'Moana — Portfolio Copilot | Preethika Poojary',
  description:
    "Your intelligent portfolio copilot to explore Preethika Poojary's AI/ML projects, hackathons, internships, skills, and verified credentials.",
};

export default function MoanaFullScreenPage() {
  return <MoanaFullScreenClient />;
}
