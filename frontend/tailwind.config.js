/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0a0810',
        surface: '#120f1a',
        card: '#1a1625',
        border: '#2a2040',
        accent: '#e8507a',
        accent2: '#c44fd4',
        gold: '#f0c060',
        muted: '#7a6a8a',
        online: '#4ade80',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        body: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
