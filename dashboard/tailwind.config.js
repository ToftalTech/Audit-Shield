/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#0a0e14",
          900: "#0f1521",
          800: "#161d2e",
          700: "#1f2a40",
          600: "#2b3854",
        },
      },
    },
  },
  plugins: [],
};
