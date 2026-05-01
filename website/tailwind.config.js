/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f5f7ff',
          100: '#e8edff',
          200: '#cdd7ff',
          300: '#a5b5ff',
          400: '#7889ff',
          500: '#4f5dff',
          600: '#3a3df0',
          700: '#2f2dc7',
          800: '#2828a0',
          900: '#1f1f74',
        },
      },
    },
  },
  plugins: [],
};
