import type { Metadata } from "next";
import { PixelExperience } from "./PixelExperience";

export const metadata: Metadata = {
  title: "阿婆嘅一日 · 像素版",
  description: "独立像素美术版本：在一个完整街市或两餸饭场景里体验陈太的日常挑战。",
  openGraph: {
    title: "阿婆嘅一日 · 像素版",
    description: "街市抢鲜、两餸饭配对——单场景像素小游戏。",
    images: [{ url: "/pixel/og.png", width: 1536, height: 1024 }],
    locale: "zh_HK",
    type: "website",
  },
  twitter: { card: "summary_large_image", images: ["/pixel/og.png"] },
};

export default function PixelPage() {
  return <PixelExperience />;
}
