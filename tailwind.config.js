/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Sampled directly from the association crest (Logo.jpg)
        pine: {
          950: '#06210F',
          900: '#0B2E17',
          800: '#023F04', // outer ring green, measured
          700: '#0F5227',
          600: '#1B6B36',
          500: '#2A8547',
        },
        gold: {
          600: '#A8781F',
          500: '#C8952B', // inner ring gold, measured
          400: '#DDB055',
          200: '#F0DCA8',
        },
        clay: '#C62828', // crest cap red - accent only
        chalk: '#F6F7F4',
        ink: '#12211A',
        muted: '#5C6B63',
        line: '#E2E6E0',
      },
      fontFamily: {
        display: ['"Archivo"', 'system-ui', 'sans-serif'],
        body: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      letterSpacing: {
        tightest: '-0.045em',
      },
      keyframes: {
        rise: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        rise: 'rise .55s cubic-bezier(.2,.7,.3,1) both',
      },
    },
  },
  plugins: [],
}
