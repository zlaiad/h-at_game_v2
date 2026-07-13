import type { Metadata } from "next";
import { PixelExperience } from "./PixelExperience";

export const metadata: Metadata = {
  title: "阿婆嘅一日 · 像素版",
  description: "粗颗粒像素版本：陪陈太过马路，并在客厅应对真假来电。",
  openGraph: {
    title: "阿婆嘅一日 · 像素版",
    description: "绿灯倒数、来电判断——两个全新的单场景像素小游戏。",
    images: [{ url: "/pixel/og.png", width: 1536, height: 1024 }],
    locale: "zh_HK",
    type: "website",
  },
  twitter: { card: "summary_large_image", images: ["/pixel/og.png"] },
};

export default function PixelPage() {
  return <PixelExperience />;
}
