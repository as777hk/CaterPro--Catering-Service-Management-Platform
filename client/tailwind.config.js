/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        caterpro: { paper: "#FDFBF7", ink: "#1E1814", primary: "#C85A17", hover: "#9E4212", accent: "#0F766E", border: "#E7E5E4" },
      },
      fontFamily: {
        sans: ["Plus Jakarta Sans", "Arial", "sans-serif"],
        serif: ["Playfair Display", "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};
