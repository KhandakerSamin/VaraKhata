import type { Metadata } from "next";

const title = "To-Let — vacant rooms and seats";
const description =
  "Browse vacant rooms and seats near universities in Bangladesh on VaraKhata's public To-Let feed. টু-লেট — খালি রুম ও সিট খুঁজুন।";

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    "to-let",
    "টু-লেট",
    "vacant seat",
    "vacant room",
    "mess seat",
    "room rent Bangladesh",
    "VaraKhata",
  ],
  alternates: {
    canonical: "/tolet",
    languages: {
      "en-US": "/tolet",
      "bn-BD": "/tolet",
    },
  },
  openGraph: {
    title: `${title} · VaraKhata`,
    description,
    url: "https://varakhata.vercel.app/tolet",
    siteName: "VaraKhata",
    type: "website",
    locale: "en_US",
    alternateLocale: ["bn_BD"],
    images: [{ url: "/icon.svg", alt: "VaraKhata" }],
  },
  twitter: {
    card: "summary",
    title: `${title} · VaraKhata`,
    description,
    images: ["/icon.svg"],
  },
};

export default function ToletLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
