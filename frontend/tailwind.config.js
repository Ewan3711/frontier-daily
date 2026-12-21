/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        agri: {
          DEFAULT: '#0B5E3B',
          dark: '#08472C',
          light: '#E8F3EE',
          50: '#F0F7F2',
          100: '#DDEFE4',
          200: '#BBDCC8',
          300: '#8FC2A5',
          400: '#5DA27D',
          500: '#34825B',
          600: '#1A6A47',
          700: '#0B5E3B',
          800: '#08472C',
          900: '#063825',
          950: '#03271A',
        },
        harvest: {
          DEFAULT: '#D9822B',
          dark: '#A95814',
          light: '#FBF0E3',
          50: '#FFF7EE',
        },
        night: {
          DEFAULT: '#06150E',
          card: '#0B2017',
          soft: '#10291D',
          line: '#1C3A2A',
        },
        page: '#F6F5F0',
        ink: '#17241C',
        muted: '#5E6D63',
      },
      fontFamily: {
        sans: [
          'Inter',
          'PingFang SC',
          'HarmonyOS Sans SC',
          'Microsoft YaHei',
          'system-ui',
          'sans-serif',
        ],
        display: [
          'Noto Serif SC',
          'Source Han Serif SC',
          'Songti SC',
          'STZhongsong',
          'SimSun',
          'serif',
        ],
      },
      boxShadow: {
        card: '0 1px 2px rgba(11, 50, 32, 0.04), 0 8px 24px -14px rgba(11, 50, 32, 0.18)',
        lift: '0 2px 4px rgba(11, 50, 32, 0.05), 0 20px 40px -18px rgba(11, 50, 32, 0.3)',
      },
    },
  },
  plugins: [],
}
