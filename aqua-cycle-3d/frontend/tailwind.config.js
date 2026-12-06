/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        navy: "#061525",
        deep: "#071E30",
        abyss: "#04101C",
        cyan: "#00D9FF",
        aqua: "#00FFC6",
        turquoise: "#13B8A6",
        ice: "#F4FBFF",
        mist: "#9DB9C9",
        slateblue: "#4A6B85",
      },
      fontFamily: {
        display: ["'Space Grotesk'", "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(0,217,255,0.16), 0 24px 70px -30px rgba(0,217,255,0.45)",
        "glow-aqua": "0 0 0 1px rgba(0,255,198,0.2), 0 24px 70px -30px rgba(0,255,198,0.4)",
        inset: "inset 0 1px 0 0 rgba(255,255,255,0.08)",
      },
      backgroundImage: {
        "grid-soft":
          "linear-gradient(to right, rgba(0,217,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,217,255,0.06) 1px, transparent 1px)",
        "radial-fade":
          "radial-gradient(circle at 50% 0%, rgba(0,217,255,0.16), transparent 60%)",
      },
      animation: {
        float: "float 9s ease-in-out infinite",
        "float-slow": "float 16s ease-in-out infinite",
        shimmer: "shimmer 2.8s linear infinite",
        "pulse-glow": "pulseGlow 4s ease-in-out infinite",
        "spin-slow": "spin 26s linear infinite",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translate3d(0,0,0)" },
          "50%": { transform: "translate3d(0,-14px,0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        pulseGlow: {
          "0%, 100%": { opacity: "0.45", transform: "scale(1)" },
          "50%": { opacity: "0.85", transform: "scale(1.06)" },
        },
      },
    },
  },
  plugins: [],
};
