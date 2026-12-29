import type { Metadata, Viewport } from "next";
import { Fraunces, Hind_Siliguri, Inter } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VaraKhata — Rent management for brokers and landlords",
  description:
    "Buildings, rooms, seats and monthly rent collection in one calm workspace, built for university-area brokers in Bangladesh.",
  applicationName: "VaraKhata",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#0C2B26",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${fraunces.variable} ${inter.variable} ${hindSiliguri.variable} font-sans antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
