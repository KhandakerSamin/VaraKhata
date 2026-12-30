import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        deep: "#0C2B26",
        brass: "#0B7558",
        stone: "#F4F7F5",
        ink: "#101828",
        mist: "#E3F2EA",
        mint: "#5EE2B0",
        jade: "#0B7558",
        pine: "#0C2B26",
        line: "#DCE8E2",
        muted: "#525E6D",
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
