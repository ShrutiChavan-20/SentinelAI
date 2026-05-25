/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        mono: ['"JetBrains Mono"', 'monospace'],
        sans: ['Syne', 'sans-serif'],
        display: ['Syne', 'sans-serif'],
      },
      colors: {
        bg: '#07080d',
        bg2: '#0c0e16',
        bg3: '#111420',
        bg4: '#161b27',
        border: '#1c2235',
        border2: '#242d45',
        cyan: '#00d4ff',
        green: '#00ff9d',
        amber: '#ffb300',
        red: '#ff3d5a',
        purple: '#b060ff',
        blue: '#4080ff',
      },
    },
  },
  plugins: [],
}
