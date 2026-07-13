import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("host") ?? "localhost:3000";
  const protocol = host.startsWith("localhost") ? "http" : "https";
  const origin = `${protocol}://${host}`;
  return {
    title: "阿婆嘅一日 · 全新手繪試玩版",
    description: "在街市和兩餸飯檔，跟陳太體驗香港長者生活中的小挑戰。",
    openGraph: {
      title: "阿婆嘅一日",
      description: "街市搶鮮、兩餸飯配對：兩個真正用 Phaser 3 製作的小遊戲。",
      images: [{ url: `${origin}/og.png`, width: 1536, height: 1024 }],
      locale: "zh_HK",
      type: "website",
    },
    twitter: { card: "summary_large_image", images: [`${origin}/og.png`] },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-Hant"><body>{children}</body></html>;
}
