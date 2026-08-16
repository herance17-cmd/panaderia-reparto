import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        masa: {
          50: "#fdf8f1",
          100: "#f8ecd9",
          500: "#b9782e",
          600: "#9c5f22",
          700: "#7d4a1c",
        },
      },
    },
  },
  plugins: [],
};
export default config;
