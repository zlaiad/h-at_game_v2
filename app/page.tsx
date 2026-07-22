import type { Metadata } from "next";
import { MirrorExperience } from "./mirror/MirrorExperience";

export const metadata: Metadata = {
  title: "阿婆嘅一日 · 體感篇",
  description: "用十段香港日常小事，體驗長者面對嘅身體限制同環境壓力。",
  openGraph: {
    title: "阿婆嘅一日 · 體感篇",
    description: "由公立醫院藥袋、小巴、安全島過路到電話騙案，親身感受香港長者一日之中嘅不便。",
    images: [{ url: "/pixel/og.png", width: 1536, height: 1024 }],
    locale: "zh_HK",
    type: "website",
  },
};

export default function HomePage() {
  return <MirrorExperience />;
}
