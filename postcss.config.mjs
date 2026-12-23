// Cascade layers and oklab colors are flattened so older phone browsers
// (Android WebView, in-app browsers) still receive the full layout.
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
    "@csstools/postcss-oklab-function": { preserve: false },
    "postcss-unwrap-layers": {},
  },
};
export default config;
