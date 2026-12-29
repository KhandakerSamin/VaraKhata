import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "VaraKhata",
    short_name: "VaraKhata",
    description:
      "Rent management for brokers and landlords — buildings, rooms, seats and monthly collections.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#F4F7F5",
    theme_color: "#0C2B26",
    lang: "en",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
