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
    description: "用十段香港日常小事，體驗長者面對嘅身體限制同環境壓力。",
    openGraph: {
      title: "阿婆嘅一日",
      description: "由公立醫院藥袋、小巴、安全島過路到電話騙案，親身感受香港長者一日之中嘅不便。",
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
