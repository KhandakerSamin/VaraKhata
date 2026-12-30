import type { Config } from "tailwindcss";

/**
 * VaraKhata design tokens — the single source of truth for colour.
 * Brand (Sir's sheet): Pine / Jade / Mint / ground (Mist).
 * Status washes are muted on purpose: paid=ok(mist), due/partial=warn,
 * overdue=danger, pending=info, WhatsApp=wa. Never hardcode a hex in a
 * component — add a token here or in globals.css instead.
 * Legacy aliases (deep/brass/stone) were removed in the design audit;
 * use pine / jade / ground.
 */
const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        pine: "#0C2B26",
        jade: "#0B7558",
        mint: "#5EE2B0",
        ground: "#F4F7F5", // Mist page ground
        mist: "#E3F2EA", // pale mint wash (ok surfaces)
        ink: "#101828",
        muted: "#525E6D",
        line: "#DCE8E2",
        // Status system (muted, never neon)
        warnwash: "#F7ECD2",
        warnink: "#7A5A12",
        dangerwash: "#FBE9E7",
        dangerborder: "#E5B4B0",
        dangerink: "#93302A",
        danger: "#C0392B",
        infowash: "#E4EBFB",
        infoink: "#2B4A8C",
        wawash: "#EAF7F0",
        waborder: "#BFE6D2",
        wa: "#128C4B",
      },
      fontFamily: {
        display: ["var(--font-fraunces)", "Georgia", "serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        bangla: ["var(--font-hind-siliguri)", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(12,43,38,0.04), 0 8px 24px -12px rgba(12,43,38,0.12)",
        pop: "0 4px 12px -2px rgba(12,43,38,0.10), 0 24px 48px -16px rgba(12,43,38,0.28)",
      },
      borderRadius: {
        card: "1.25rem",
        panel: "1rem",
      },
    },
  },
  plugins: [],
};

export default config;
