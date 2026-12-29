import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        deep: "#0E2A28",
        brass: "#C6A15B",
        stone: "#F8F7F4",
        ink: "#101828",
        mist: "#E9EFEA",
        line: "#E7E2D6",
        muted: "#667085",
      },
      fontFamily: {
        display: ["var(--font-fraunces)", "Georgia", "serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        bangla: ["var(--font-hind-siliguri)", "sans-serif"],
      },
      boxShadow: {
        soft: "0 18px 45px rgba(16, 24, 40, 0.07)",
      },
    },
  },
  plugins: [],
};

export default config;
