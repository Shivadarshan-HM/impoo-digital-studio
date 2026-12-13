import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ErrorBoundary } from "@/components/ErrorBoundary";

const cinzel = localFont({
  src: "./fonts/cinzel-latin.woff2",
  weight: "400 600",
  style: "normal",
  variable: "--font-brand",
  display: "swap",
});

const cormorantGaramond = localFont({
  src: [
    {
      path: "./fonts/cormorant-garamond-normal-latin.woff2",
      weight: "400 700",
      style: "normal",
    },
    {
      path: "./fonts/cormorant-garamond-italic-latin.woff2",
      weight: "400 700",
      style: "italic",
    },
  ],
  variable: "--font-cormorant-garamond",
  display: "swap",
});

const manrope = localFont({
  src: "./fonts/manrope-latin.woff2",
  weight: "400 600",
  style: "normal",
  variable: "--font-manrope",
  display: "swap",
});

const jetbrainsMono = localFont({
  src: "./fonts/jetbrains-mono-latin.woff2",
  weight: "400 500",
  style: "normal",
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://impodigitalstudio.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "IMPOO Digital Studio — Luxury Wedding Photography & Cinematography in Mysore & HD Kote",
    template: "%s | IMPOO Digital Studio",
  },
  description:
    "Award-winning wedding photography and cinematography studio in Heggadadevanakote (HD Kote), Mysore, Karnataka. Specializing in sacred wedding vows, pre-wedding stories, Haldi rituals, receptions, baby shoots, and luxury wedding albums.",
  keywords: [
    "wedding photography Mysore",
    "wedding photographer Heggadadevanakote",
    "HD Kote wedding studio",
    "Karnataka wedding cinematography",
    "pre-wedding shoot Mysore",
    "Haldi ceremony photography",
    "reception photography Mysore",
    "baby shoot Heggadadevanakote",
    "IMPOO Digital Studio",
    "IMPO Digital Studio",
    "Ravikumar IMPOO",
  ],
  authors: [{ name: "Ravikumar IMPOO", url: siteUrl }],
  creator: "IMPOO Digital Studio",
  publisher: "IMPOO Digital Studio",
  formatDetection: {
    email: false,
    address: true,
    telephone: true,
  },
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "IMPOO Digital Studio — Luxury Wedding Photography & Cinematography",
    description:
      "Award-winning wedding photography and cinematography studio based in Heggadadevanakote (HD Kote) & Mysore, Karnataka. Preserving sacred vows and emotions with timeless editorial grace.",
    url: siteUrl,
    siteName: "IMPOO Digital Studio",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "/portfolio/wedding/cover.jpg",
        width: 1200,
        height: 630,
        alt: "IMPOO Digital Studio — Luxury Wedding Photography in Mysore & HD Kote",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "IMPOO Digital Studio — Luxury Wedding Photography & Cinematography",
    description:
      "Award-winning wedding photography and cinematography studio based in Heggadadevanakote (HD Kote) & Mysore, Karnataka.",
    images: ["/portfolio/wedding/cover.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${cormorantGaramond.variable} ${manrope.variable} ${jetbrainsMono.variable} ${cinzel.variable} h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full bg-[#090909] text-[#F5F2EB]">
        <ErrorBoundary>
          {children}
        </ErrorBoundary>
      </body>
    </html>
  );
}
