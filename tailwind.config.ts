import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: { DEFAULT: "#06080c", 2: "#0a0d13", 3: "#0d1119" },
        panel: { DEFAULT: "#10151f", 2: "#161d2a", 3: "#1d2638", 4: "#252f44" },
        border: { DEFAULT: "#243044", 2: "#34465e", 3: "#475c79" },
        ink: { DEFAULT: "#f0f4f8", 2: "#c8d0db", muted: "#7b8da3", dim: "#54657d" },
        accent: { DEFAULT: "#00d4aa", 2: "#00f0c2" },
        info: "#0099ff",
        danger: "#ff4d6a",
        warn: "#ffd700",
        purple: "#a78bfa",
        gold: "#fbbf24",
        war: "#ff3838"
      },
      fontFamily: {
        sans: ["Geist", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["'Geist Mono'", "ui-monospace", "monospace"]
      },
      boxShadow: {
        glow: "0 0 24px rgba(0,212,170,.35)",
        "glow-red": "0 0 24px rgba(255,56,56,.45)",
        soft: "0 4px 14px rgba(0,0,0,.25)",
        hard: "0 8px 28px rgba(0,0,0,.4)"
      },
      keyframes: {
        pulseGlow: {
          "0%,100%": { boxShadow: "0 0 0 0 rgba(0,212,170,.4)" },
          "50%": { boxShadow: "0 0 0 12px rgba(0,212,170,0)" }
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" }
        }
      },
      animation: {
        "pulse-glow": "pulseGlow 2s ease-in-out infinite",
        shimmer: "shimmer 2.5s linear infinite"
      }
    }
  },
  plugins: []
};
export default config;
