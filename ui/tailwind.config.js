// tailwind.config.js
const defaultTheme = require("tailwindcss/defaultTheme");

module.exports = {
    darkMode: "media",
    content: [
        "./pages/**/*.{js,ts,jsx,tsx}",
        "./components/**/*.{js,ts,jsx,tsx}",
        "./src/**/*.{js,ts,jsx,tsx}",
        "./utils/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            fontFamily: {
                sans: ["DM Sans", ...defaultTheme.fontFamily.sans],
                display: ["Rubik", ...defaultTheme.fontFamily.sans],
            },
            colors: {
                imperials: {
                    canvas: "#EEF3FB",
                    surface: "#F7FAFE",
                    ink: "#0F2342",
                    muted: "#475D7A",
                    sunset: {
                        amber: "#F6943F",
                        vermilion: "#E85726",
                        brick: "#B82919",
                        tint: "#FFF1E6",
                    },
                    ocean: {
                        sky: "#8EC3F5",
                        cerulean: "#4589D6",
                        cobalt: "#1E529B",
                        navy: "#0F2D5C",
                    },
                },
            },
        },
    },
    plugins: [require("@tailwindcss/forms")],
};
