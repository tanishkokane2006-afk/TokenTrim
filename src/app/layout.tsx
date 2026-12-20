import type { Metadata } from "next";
import "./globals.css";

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "TokenTrim by Meterline — Cut LLM Bills Without Breaking Quality",
    template: "%s | TokenTrim by Meterline",
  },
  description:
    "Describe your LLM workloads in plain English or enter token volumes for a deterministic savings breakdown across 6 providers, caching, batch, routing, and committed capacity.",
  openGraph: {
    title: "TokenTrim by Meterline — LLM Cost Optimizer",
    description:
      "Instant, deterministic LLM cost optimization across OpenAI, Anthropic, Gemini, Mistral, DeepSeek, and Llama.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "TokenTrim by Meterline — LLM Cost Optimizer",
    description:
      "Find out how much you can cut from your monthly LLM API spend without sacrificing quality.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
