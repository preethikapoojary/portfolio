import type { Metadata } from "next";
import MashaFullScreenClient from "@/components/public/masha/MashaFullScreenClient";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Masha — AI Portfolio Copilot",
    description:
      "Ask Masha anything about Preethika Poojary's AI/ML projects, hackathons, internships, skills, certificates, and blog posts.",
    path: "/masha",
  });
}

export default function MashaFullScreenPage() {
  return <MashaFullScreenClient />;
}
