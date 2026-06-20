/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          900: '#0F1B2D',
        },
        blue: {
          600: '#2563EB',
        },
        amber: {
          500: '#F59E0B',
        },
        slate: {
          200: '#E5E7EB',
          500: '#6B7280',
        },
      },
    },
  },
  plugins: [],
};
