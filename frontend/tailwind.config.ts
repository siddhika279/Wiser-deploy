import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        wiser: {
          black: "#000000",
          neon: "#8BFF3F",
          lime: "#65E41A",
          emerald: "#10B981",
          muted: "#121212",
          text: "#E5E7EB",
          soft: "#A1A1AA",
        },
      },
      boxShadow: {
        glass: "0 12px 40px rgba(16, 185, 129, 0.12)",
      },
      backgroundImage: {
        "wiser-gradient":
          "linear-gradient(135deg, #8BFF3F 0%, #65E41A 45%, #10B981 100%)",
      },
    },
  },
  plugins: [],
};

export default config;
