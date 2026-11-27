import type { Metadata, Viewport } from "next";
import { BRAND_NAME } from "@/lib/brand";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#ffffff",
};

const TITLE = `${BRAND_NAME} · Spec-driven builder`;
const DESCRIPTION =
  "Describe an app in plain English. Answer some questions. Approve the spec. See the app as the builder makes it.";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.SITE_URL ?? "http://localhost:3000",
  ),
  robots: {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  },
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: BRAND_NAME,
    locale: "en_AU",
    url: "/",
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-AU"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}
