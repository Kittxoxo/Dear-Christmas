import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#FBF6EC",
        ivory: "#F4EBD8",
        parchment: "#EFE2C6",
        forest: { DEFAULT: "#1F4D3A", deep: "#143528", night: "#0E261D", soft: "#2F6B4F" },
        berry: { DEFAULT: "#B3282D", deep: "#8C1C21", soft: "#D25A55" },
        gold: { DEFAULT: "#C9A45C", light: "#E6CD94", deep: "#A07F3A" },
        glow: "#FFF4D6",
        ink: "#2B2420",
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        hand: ["var(--font-hand)", "cursive"],
      },
      boxShadow: {
        card: "0 1px 0 rgba(43,36,32,.04), 0 12px 32px -12px rgba(43,36,32,.25)",
        glow: "0 0 40px rgba(255,214,140,.45)",
      },
    },
  },
  plugins: [],
};

export default config;
