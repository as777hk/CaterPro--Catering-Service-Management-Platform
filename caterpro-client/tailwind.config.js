/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Saffron Terracotta Accent
        brand: {
          50: "#FDF4EE",
          100: "#FAE4D4",
          200: "#F4C5A6",
          300: "#EC9D6E",
          400: "#DC723B",
          500: "#C55622",
          600: "#B84A1B",
          700: "#963A13",
          800: "#782F12",
          900: "#5F2610",
        },
        // Deep Culinary Olive-Charcoal & Warm Linen Neutrals
        espresso: {
          50: "#F6F3EC",
          100: "#ECE6DA",
          200: "#DFD7C8",
          300: "#C7BCAA",
          400: "#9C9283",
          500: "#6F6A61",
          600: "#4F524B",
          700: "#343E37",
          800: "#1D3228",
          900: "#14261E",
        },
        // Burnished Brass Gold
        gold: {
          50: "#FBF7EC",
          100: "#F5EAD0",
          200: "#E8D4A8",
          400: "#D4A853",
          500: "#C6923A",
          600: "#A87727",
        },
        sage: {
          50: "#EEF8F4",
          100: "#D1EFE3",
          600: "#1B6B53",
          700: "#155441",
        },
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
        serif: ["var(--font-playfair)", "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};
