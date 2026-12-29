import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import ServiceWorkerRegistrar from "../components/ServiceWorkerRegistrar";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#06070A",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "VIBE",
  description:
    "Upload audio for real-time mastering, 25 studio profiles, sound booster, and distraction-free zen listening.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "VIBE",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/pwa-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/pwa-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    title: "VIBE",
    description:
      "Upload audio for real-time mastering, 25 studio profiles, sound booster, and distraction-free zen listening.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "VIBE",
    description:
      "Upload audio for real-time mastering, 25 studio profiles, sound booster, and distraction-free zen listening.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`dark ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-[#06070A] text-[#F4F4F6] antialiased selection:bg-[#FF6B4A] selection:text-[#140805]"
      >
        <ServiceWorkerRegistrar />
        {children}
      </body>
    </html>
  );
}
