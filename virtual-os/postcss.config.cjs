/**
 * Le sous-projet virtual-os utilise Tailwind 4 via @tailwindcss/vite.
 * Cette configuration vide empêche Vite de remonter au PostCSS Tailwind 3
 * du projet parent, qui ne comprend pas les couches CSS Tailwind 4.
 */
module.exports = {
  plugins: {},
};
