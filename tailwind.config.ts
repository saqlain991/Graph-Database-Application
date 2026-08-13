import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0E1116",
        panel: "#161B22",
        panel2: "#1C232D",
        line: "#232B36",
        fg: "#E6E9EF",
        muted: "#8B94A3",
        vendor: "#5B8DEF",
        employee: "#4FB0A5",
        risk: "#E0A34E",
        danger: "#E06C5E",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
        display: ["var(--font-display)", "var(--font-sans)", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
