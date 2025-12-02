// tailwind.config.js
module.exports = {
  darkMode: 'class',
  content: [
    './components/**/*.{vue,js}',
    './layouts/**/*.vue',
    './pages/**/*.vue',
    './app.vue'
  ],
  theme: {
    extend: {
      colors: {
        primary: '#845ADF',
        'background-light': '#FFFFFF',
        'background-dark': '#171121',
        'content-light': '#141117',
        'content-dark': '#FFFFFF',
        'subtle-light': '#716487',
        'subtle-dark': '#A8A2B3',
        'border-light': '#DFDCE5',
        'border-dark': '#393348',
      },
      fontFamily: {
        display: ['Work Sans', 'sans-serif']
      },
      borderRadius: {
        DEFAULT: '0.5rem',
        lg: '0.75rem',
        xl: '1rem',
        full: '9999px'
      }
    }
  },
  plugins: [require('@tailwindcss/forms')]
}
