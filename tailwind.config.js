/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        eco: {
          primary: '#10B981',   
          light: '#D1FAE5',     
          dark: '#065F46',      
          bg: '#F9FAFB',        
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      }
    },
  },
  plugins: [],
}