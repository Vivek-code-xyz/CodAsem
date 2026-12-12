import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://codeasem.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "CodeAsem | Intel 8085 Microprocessor IDE & Simulator",
    template: "%s | CodeAsem",
  },
  description:
    "CodeAsem is a browser-based Intel 8085 microprocessor IDE and hardware simulator featuring a 2-pass assembler, 256-opcode execution engine, live register & flag inspection, 64 KB memory map, stack collision protection, and dynamic I/O ports (00H–FFH).",
  keywords: [
    "CodeAsem",
    "8085 simulator",
    "Intel 8085 IDE",
    "8085 microprocessor simulator online",
    "8085 assembler",
    "8085 assembly playground",
    "microprocessor simulator",
    "Vivek Khasiya",
  ],
  authors: [
    {
      name: "Vivek Khasiya",
      url: "https://www.linkedin.com/in/vivek-khasiya-0aa6b1305/",
    },
  ],
  creator: "Vivek Khasiya",
  publisher: "Vivek Khasiya",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "CodeAsem",
    title: "CodeAsem | Intel 8085 Microprocessor IDE & Simulator",
    description:
      "Write, assemble, step, and debug Intel 8085 assembly in your browser with live registers, flags, 64 KB memory map, stack inspector, and 256 dynamic I/O ports.",
    images: [
      {
        url: "/manual/05-run-output.png",
        width: 1024,
        height: 576,
        alt: "CodeAsem 8085 Microprocessor IDE & Simulator Workspace",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "CodeAsem | Intel 8085 Microprocessor IDE & Simulator",
    description:
      "Browser-based Intel 8085 assembly IDE with 2-pass assembler, live register/flag inspection, 64 KB memory map, and 256 I/O ports.",
    images: ["/manual/05-run-output.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  verification: {
    google: "NKIOZqfgRAveNdrFiEGTYkD1XFevd8Sh6RT4qAV3-wI",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${inter.className}`}>
      <body className={`${inter.className} antialiased font-sans`}>{children}</body>
    </html>
  );
}
