import type { Metadata, Viewport } from "next";
// Self-hosted fonts (Fontsource) — next/font/google broke the Vercel
// production build (loader TypeError), so fonts ship with the bundle.
import "@fontsource-variable/fraunces";
import "@fontsource-variable/inter";
import "@fontsource/hind-siliguri/400.css";
import "@fontsource/hind-siliguri/500.css";
import "@fontsource/hind-siliguri/600.css";
import "@fontsource/hind-siliguri/700.css";
import "./globals.css";
import { LangProvider } from "@/lib/i18n";
import { StoreProvider } from "@/lib/store";
import { ServiceWorkerRegister } from "@/components/InstallPrompt";

const siteUrl = "https://varakhata.vercel.app";
const siteTitle = "VaraKhata — Rent management for property managers and landlords";
const siteDescription =
  "Buildings, rooms, seats and monthly rent collection in one calm workspace, built for university-area property managers in Bangladesh. ভাড়া খাতা — English / বাংলা।";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteTitle,
    template: "%s · VaraKhata",
  },
  description: siteDescription,
  keywords: [
    "VaraKhata",
    "ভাড়া খাতা",
    "rent management",
    "rent collection",
    "property manager software",
    "landlord software",
    "seat rent",
    "mess rent",
    "to-let",
    "Bangladesh",
    "bKash rent payment",
  ],
  applicationName: "VaraKhata",
  manifest: "/manifest.webmanifest",
  alternates: {
    canonical: "/",
    languages: {
      "en-US": "/",
      "bn-BD": "/",
    },
  },
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    url: siteUrl,
    siteName: "VaraKhata",
    type: "website",
    locale: "en_US",
    alternateLocale: ["bn_BD"],
    images: [
      {
        url: "/icon.svg",
        alt: "VaraKhata",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: siteTitle,
    description: siteDescription,
    images: ["/icon.svg"],
  },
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
        className="font-sans antialiased"
      >
        <a href="#main" className="skip-link">Skip to content · মূল অংশে যান</a>
        <LangProvider>
          <StoreProvider>
            <ServiceWorkerRegister />
            {children}
          </StoreProvider>
        </LangProvider>
      </body>
    </html>
  );
}
