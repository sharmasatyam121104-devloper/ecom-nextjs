import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Layout from "@/components/Layout";
import Providers from "@/components/Providers";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const fallbackUrl = "http://localhost:3000";
const siteUrl = process.env.SERVER?.startsWith("http")
  ? process.env.SERVER
  : fallbackUrl;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Ecom Shops — Online shopping made simple",
    template: "%s · Ecom Shops",
  },
  description:
    "Ecom Shops is a modern online store — browse products, add to cart and pay securely with Razorpay.",
  keywords: ["ecommerce", "online shopping", "ecom shops", "razorpay store"],
  openGraph: {
    title: "Ecom Shops",
    description:
      "Browse products, add to cart and pay securely with Razorpay.",
    url: siteUrl,
    siteName: "Ecom Shops",
    type: "website",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#4f46e5",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable} data-scroll-behavior="smooth">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <Providers>
          <Layout>{children}</Layout>
        </Providers>
      </body>
    </html>
  );
}