import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("host") ?? "localhost:3000";
  const protocol = host.startsWith("localhost") ? "http" : "https";
  const origin = `${protocol}://${host}`;
  return {
    title: "阿婆嘅一日",
    description: "陪陳太晨運、飲茶、截小巴、過馬路，仲要喺客廳分辨真假來電。",
    openGraph: {
      title: "阿婆嘅一日",
      description: "五個香港日常生活小遊戲，陪陳太完成一日挑戰。",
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
