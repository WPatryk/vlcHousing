import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        oceanic: {
          950: "#060a12",
          900: "#0b1120",
          850: "#0e172a",
          800: "#131f38",
          750: "#182848",
          700: "#1e335b",
          600: "#2a467c",
        },
        slate: {
          750: "#243247",
          850: "#131c31",
          900: "#0b1120",
          950: "#060a12",
        },
        brand: {
          50: "#fff7ed",
          100: "#ffedd5",
          400: "#fb923c",
          500: "#f97316",
          600: "#ea580c",
          700: "#c2410c",
        },
        valencia: {
          50: "#fff7ed",
          100: "#ffedd5",
          200: "#fed7aa",
          300: "#fdba74",
          400: "#fb923c",
          500: "#f97316",
          600: "#ea580c",
          700: "#c2410c",
          800: "#9a3412",
          900: "#7c2d12",
          orange: "#f97316",
          darkOrange: "#ea580c",
          gold: "#f59e0b",
        },
        mediterranean: {
          50: "#f0f9ff",
          100: "#e0f2fe",
          400: "#38bdf8",
          500: "#0ea5e9",
          600: "#0284c7",
          700: "#0369a1",
          azure: "#0284c7",
        },
      },
      boxShadow: {
        glow: "0 0 25px -5px rgba(249, 115, 22, 0.25)",
        "glow-azure": "0 0 25px -5px rgba(2, 132, 199, 0.25)",
      },
    },
  },
  plugins: [],
};
export default config;
