import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("host") ?? "localhost:3000";
  const protocol = host.startsWith("localhost") ? "http" : "https";
  const origin = `${protocol}://${host}`;
  return {
    title: "阿婆嘅一日 · 粗像素版",
    description: "陪陈太晨运、饮茶、截小巴、过马路，并在客厅应对真假来电。",
    openGraph: {
      title: "阿婆嘅一日",
      description: "五个单场景粗像素 Phaser 3 生活小游戏。",
      images: [{ url: `${origin}/pixel/og.png`, width: 1536, height: 1024 }],
      locale: "zh_HK",
      type: "website",
    },
    twitter: { card: "summary_large_image", images: [`${origin}/pixel/og.png`] },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-Hant"><body>{children}</body></html>;
}
