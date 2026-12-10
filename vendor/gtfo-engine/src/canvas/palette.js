// Colours live once, in CSS custom properties, as "r, g, b" triplets. The
// canvas reads the same variables, so a theme switch restyles HTML and canvas
// together, and each side can add its own alpha.
//
//   --bg  --fg-rgb  --accent-rgb  --alert-rgb

/**
 * @typedef {object} Palette
 * @property {string} bg any CSS colour
 * @property {string} fg "r, g, b"
 * @property {string} accent "r, g, b"
 * @property {string} alert "r, g, b"
 */

/** @type {Palette} */
export const FALLBACK_PALETTE = { bg: "#050605", fg: "214, 218, 210", accent: "232, 163, 61", alert: "226, 78, 60" };

/**
 * @param {Element} [el] read the variables as seen by this element
 * @returns {Palette}
 */
export function readPalette(el = document.documentElement) {
  const s = getComputedStyle(el);
  /** @param {string} name @param {string} fb */
  const v = (name, fb) => s.getPropertyValue(name).trim() || fb;
  return {
    bg: v("--bg", FALLBACK_PALETTE.bg),
    fg: v("--fg-rgb", FALLBACK_PALETTE.fg),
    accent: v("--accent-rgb", FALLBACK_PALETTE.accent),
    alert: v("--alert-rgb", FALLBACK_PALETTE.alert),
  };
}

/** @param {string} rgb "r, g, b" @param {number} a @returns {string} */
export const rgba = (rgb, a) => `rgba(${rgb},${a.toFixed(3)})`;

/**
 * `levels` styles from transparent to `max` alpha, for brightness-bucketed
 * batch drawing (see GraphRenderer).
 * @param {string} rgb @param {number} max @param {number} levels
 * @returns {string[]}
 */
export const ramp = (rgb, max, levels) => Array.from({ length: levels }, (_, l) => rgba(rgb, (l / (levels - 1)) * max));

export const FONT_FAMILY = `"JetBrains Mono", "IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace`;

/** @param {number} px @param {number} [weight] @returns {string} */
export const font = (px, weight = 500) => `${weight} ${px}px ${FONT_FAMILY}`;
