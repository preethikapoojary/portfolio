import type { Metadata } from "next";
import MoanaFullScreenClient from "@/components/public/moana/MoanaFullScreenClient";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Moana — AI Portfolio Copilot",
    description:
      "Ask Moana anything about Preethika Poojary's AI/ML projects, hackathons, internships, skills, certificates, and blog posts.",
    path: "/moana",
  });
}

export default function MoanaFullScreenPage() {
  return <MoanaFullScreenClient />;
}
