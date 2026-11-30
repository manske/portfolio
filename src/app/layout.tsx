import type { Metadata } from "next";
import { config } from "@/config/index.js";
import { Inter } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

// `variable` exposes the font as --font-inter so the h5ad viewer can use this same
// Inter instead of loading its own copy.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

const DESCRIPTION =
  "Nathan Manske is a design engineer. Product design, front-end and data visualization work, including LatchBio's console for scientists.";

export const metadata: Metadata = {
  metadataBase: new URL(config.BASE_URL),
  title: config.TITLE_BASE,
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: config.TITLE_BASE,
    title: config.TITLE_BASE,
    description: DESCRIPTION,
    url: "/",
  },
  twitter: { card: "summary", title: config.TITLE_BASE, description: DESCRIPTION },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <head>
        <link
          rel="icon"
          type="image/png"
          sizes="32x32"
          href="/favicon-32x32.png"
        />
        <link
          rel="icon"
          type="image/png"
          sizes="16x16"
          href="/favicon-16x16.png"
        />
      </head>
      <body className={inter.className}>
        <Navbar />
        {children}
        <Footer />
      </body>
    </html>
  );
}
