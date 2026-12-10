/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#0A0A0C', 900: '#0D0D10', 850: '#111114', 800: '#16161A',
          750: '#1B1B20', 700: '#232329', 600: '#2E2E36', 500: '#3C3C46',
        },
        brand: {
          50: '#FFF4EC', 100: '#FFE6D3', 200: '#FFC9A3', 300: '#FFA96E',
          400: '#FF8C3B', 500: '#F97316', 600: '#E25E08', 700: '#B84A06',
          800: '#8F3A08', 900: '#6B2C08',
        },
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'Segoe UI', 'Tahoma', 'Noto Sans Arabic', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 0 0 rgba(255,255,255,0.03) inset, 0 8px 24px -12px rgba(0,0,0,0.6)',
      },
      borderRadius: { xl2: '1.25rem' },
      keyframes: {
        pop: { '0%': { transform: 'scale(.97)', opacity: '0' }, '100%': { transform: 'scale(1)', opacity: '1' } },
        slideUp: { '0%': { transform: 'translateY(12px)', opacity: '0' }, '100%': { transform: 'translateY(0)', opacity: '1' } },
      },
      animation: { pop: 'pop .18s ease-out', slideUp: 'slideUp .22s ease-out' },
    },
  },
  plugins: [],
};
