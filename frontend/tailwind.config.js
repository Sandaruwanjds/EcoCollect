/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          900: '#0b132b',
          800: '#131f3d',
          700: '#1c2c52',
        },
      },
    },
  },
  plugins: [],
}
