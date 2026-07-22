import type { Metadata } from "next";
import { PixelExperience } from "./PixelExperience";

export const metadata: Metadata = {
  title: "阿婆嘅一日",
  description: "晨運、飲茶、截小巴、過馬路同來電判斷，五個生活挑戰。",
  openGraph: {
    title: "阿婆嘅一日",
    description: "五個香港日常生活小遊戲，陪陳太完成一日挑戰。",
    images: [{ url: "/pixel/og.png", width: 1536, height: 1024 }],
    locale: "zh_HK",
    type: "website",
  },
  twitter: { card: "summary_large_image", images: ["/pixel/og.png"] },
};

export default function PixelPage() {
  return <PixelExperience />;
}
