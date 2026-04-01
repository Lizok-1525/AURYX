import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        gold: {
          50: '#fdfaf2',
          100: '#f9f1de',
          200: '#f1e2bb',
          300: '#e5cd8d',
          400: '#d5b05c',
          500: '#c5a059', // Primary Auryx Gold
          600: '#b38d4f',
          700: '#967140',
          800: '#7a5b3a',
          900: '#644b34',
          950: '#38291c',
        },
        'brand-gold': '#C5A059',
        'brand-gold-muted': '#C5A05940',
        'brand-dark': '#050505',
        'brand-surface': '#111111',
        'brand-surface-light': '#1a1a1a',
      },
      borderRadius: {
        '2.5rem': '2.5rem',
        '3rem': '3rem',
      },
      boxShadow: {
        'gold-glow': '0 0 20px rgba(197, 160, 89, 0.15)',
        'gold-glow-strong': '0 0 35px rgba(197, 160, 89, 0.3)',
      }
    },
  },
  plugins: [],
};
export default config;
