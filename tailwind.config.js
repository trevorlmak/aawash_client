/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        paper: '#f6f5f2',
        ink: '#18181b',
        accent: '#2563eb',
      },
      boxShadow: {
        soft: '0 2px 10px -4px rgba(24, 24, 27, 0.08)',
      },
    },
  },
  plugins: [],
};
