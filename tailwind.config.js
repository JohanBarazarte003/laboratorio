/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        bebas: ['"Bebas Neue"', 'sans-serif'],
        pacifico: ['Pacifico', 'cursive'],
        'noto-emoji': ['"Noto Color Emoji"', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

