/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{vue,js,ts,jsx,tsx}',
    './src/renderer/**/*.{vue,js,ts,jsx,tsx}'
  ],
  theme: {
    extend: {
      minHeight: {
        'screen-100': 'calc(100vh - 100px)'
      },
      fontFamily: {
        sans: ['Roboto', 'sans-serif']
      },
      colors: {
        main: '#10B981',
        primary: '#333333',
        secondary: '#666666',
        v1: '#f8f9fa',
        v2: '#d6d6d6'
      },
      boxShadow: {
        'sd-main': '0 5px 20px 0 rgba(0, 0, 0, 0.05)'
      }
    }
  },
  plugins: []
}
