import type { Metadata } from "next";
import { PixelExperience } from "./PixelExperience";

export const metadata: Metadata = {
  title: "阿婆嘅一日 · 像素版",
  description: "粗颗粒像素版本：晨运、饮茶、截小巴、过马路和来电判断五个生活挑战。",
  openGraph: {
    title: "阿婆嘅一日 · 像素版",
    description: "五个单场景粗像素 Phaser 3 生活小游戏。",
    images: [{ url: "/pixel/og.png", width: 1536, height: 1024 }],
    locale: "zh_HK",
    type: "website",
  },
  twitter: { card: "summary_large_image", images: ["/pixel/og.png"] },
};

export default function PixelPage() {
  return <PixelExperience />;
}
