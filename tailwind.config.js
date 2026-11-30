/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          dark: '#111318',
          surface: '#FFFFFF',
          elevated: '#F5F6F8',
          orange: '#FF6B18',
          orangeHover: '#E55807',
          steel: '#626B75',
          ivory: '#F5F5F2',
          muted: '#626B75',
          border: '#E5E7EB',
          borderHover: 'rgba(255, 107, 24, 0.5)',
        },
      },
      fontFamily: {
        sans: ['Manrope', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Manrope', 'system-ui', 'sans-serif'],
      },
      letterSpacing: {
        widest: '.2em',
      },
      boxShadow: {
        'glow-orange': '0 0 35px -5px rgba(255, 107, 24, 0.25)',
        'elevated': '0 20px 40px -15px rgba(0, 0, 0, 0.12)',
        'card': '0 2px 12px rgba(0,0,0,0.06)',
      },
      backgroundImage: {
        'grid-pattern': "radial-gradient(rgba(255, 107, 24, 0.06) 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
};
