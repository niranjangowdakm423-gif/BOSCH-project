/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Montserrat"', '"Space Grotesk"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        mayhem: {
          crimson: '#C90024',
          darkRed: '#A62623',
          lightRed: '#C94B47',
          bg: '#0A0A0A',
          card: '#111111',
          panel: '#161616',
          border: '#262626',
          borderLight: '#383838',
          textMuted: '#777777',
          textLight: '#DDDDDD',
          white: '#FFFFFF',
        },
        ev: {
          pure: '#000000',
          deep: '#080808',
          charcoal: '#111111',
          surface: '#161616',
          dark: '#1C1C1C',
          border: '#262626',
          borderLight: '#383838',
          medium: '#777777',
          light: '#D0D0D0',
          white: '#FFFFFF',
          crimson: '#C90024',
          darkRed: '#A62623',
        },
      },
      boxShadow: {
        'subtle': '0 1px 2px 0 rgba(0, 0, 0, 0.9)',
        'premium': '0 8px 30px rgba(0, 0, 0, 0.95)',
        'crimson': '0 0 25px -4px rgba(201, 0, 36, 0.45)',
      },
    },
  },
  plugins: [],
};
