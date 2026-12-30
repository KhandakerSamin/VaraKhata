import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "VaraKhata",
    short_name: "VaraKhata",
    description:
      "Rent management for property managers and landlords — buildings, rooms, seats and monthly collections.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#F4F7F5",
    theme_color: "#0C2B26",
    lang: "en",
    shortcuts: [
      {
        name: "Manager dashboard",
        short_name: "Dashboard",
        description: "Collections, due list and approvals",
        url: "/dashboard",
        icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
      },
      {
        name: "Resident portal",
        short_name: "My bill",
        description: "Your seat, bill and payment history",
        url: "/tenant",
        icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
      },
      {
        name: "To-Let feed",
        short_name: "To-Let",
        description: "Find a vacant seat or room",
        url: "/tolet",
        icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
      },
    ],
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
