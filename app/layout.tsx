import type { Metadata, Viewport } from "next";
import { Onest } from "next/font/google";
import "@/design-system/tokens.css";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://getkadr.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Kadr — architecture process, shared",
    template: "%s · Kadr",
  },
  description:
    "Post the process, not just the render. Share kadr.co/@you and get critique with a lens.",
  applicationName: "Kadr",
  openGraph: {
    title: "Kadr — architecture process, shared",
    description:
      "Post the process, not just the render. Share kadr.co/@you and get critique with a lens.",
    siteName: "Kadr",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#050505",
  colorScheme: "dark",
};

const onest = Onest({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-onest",
  weight: ["400", "500", "600"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${onest.variable} font-sans antialiased`}>{children}</body>
    </html>
  );
}
