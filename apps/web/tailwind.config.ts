import type { Config } from 'tailwindcss'
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#1f7ae0',
          dark: '#165faa',
          light: '#5aa2ff',
        }
      }
    }
  },
  plugins: [],
}
export default config
