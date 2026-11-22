import type { Config } from "tailwindcss";

const token = (name: string) => `color-mix(in srgb, var(--${name}) calc(<alpha-value> * 100%), transparent)`;

const tokenColors = Object.fromEntries(
  [
    "page", "paper", "raised", "text", "muted", "line", "control",
    "cobalt", "cobalt-deep", "on-cobalt", "soft-cobalt", "clay", "soft-clay",
    "ochre", "good", "soft-good", "bad",
    "tile-ground", "tile-wash", "tile-ink", "tile-dot", "sky", "sun", "sea", "sea-line", "roof",
    "glaze-hi", "glaze-lo", "shadow", "shadow-strong", "shade",
  ].map((name) => [name, token(name)]),
);

const cobaltScale = {
  50: token("soft-cobalt"),
  100: token("soft-cobalt"),
  200: token("tile-wash"),
  300: token("tile-wash"),
  400: token("cobalt"),
  500: token("cobalt"),
  600: token("cobalt"),
  700: token("cobalt-deep"),
  800: token("cobalt-deep"),
  900: token("text"),
};

const goodScale = {
  50: token("soft-good"),
  100: token("soft-good"),
  200: token("line"),
  300: token("line"),
  400: token("good"),
  500: token("good"),
  600: token("good"),
  700: token("good"),
  800: token("good"),
  900: token("good"),
};

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", '"Segoe UI"', "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", '"Iowan Old Style"', "Georgia", "serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      fontSize: {
        "fs-xs": "var(--fs-xs)",
        "fs-sm": "var(--fs-sm)",
        "fs-base": "var(--fs-base)",
        "fs-md": "var(--fs-md)",
        "fs-lg": "var(--fs-lg)",
        "fs-xl": "var(--fs-xl)",
        "fs-2xl": "var(--fs-2xl)",
        "fs-3xl": "var(--fs-3xl)",
      },
      borderRadius: {
        tile: "var(--r-tile)",
        control: "var(--r-control)",
        card: "var(--r-card)",
        plate: "var(--r-plate)",
      },
      colors: {
        ...tokenColors,
        background: token("page"),
        foreground: token("text"),
        brand: cobaltScale,
        valencia: {
          ...cobaltScale,
          orange: token("cobalt"),
          darkOrange: token("cobalt-deep"),
          gold: token("ochre"),
        },
        mediterranean: { ...cobaltScale, azure: token("cobalt") },
        terracotta: cobaltScale,
        sage: goodScale,
        atelier: {
          linen: token("page"),
          linenDark: token("raised"),
          stone: token("line"),
          espresso: token("text"),
        },
        partner: {
          patryk: "#38bdf8",
          marlena: "#f472b6",
          both: "#a855f7",
        },
      },
      boxShadow: {
        glow: "0 6px 18px var(--shadow)",
        "glow-azure": "0 6px 18px var(--shadow)",
        "glow-terracotta": "0 8px 20px var(--shadow-strong)",
      },
    },
  },
  plugins: [],
};
export default config;
