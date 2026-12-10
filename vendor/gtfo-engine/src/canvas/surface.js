import { readPalette } from "./palette.js";

// One canvas, sized to its CSS box at device resolution, with an optional
// frame loop. Everything canvas-based goes through this so it all shares the
// same rules:
//   - drawing units are CSS pixels (the DPR scale is applied for you)
//   - `hair` is the width of one device pixel: lines that thin take Skia's
//     fast hairline path (on a 2500-edge graph that took a third off the
//     page's CPU use)
//   - the loop is capped at `fps`. Below ~50 fps it SLEEPS between frames
//     (setTimeout, then one requestAnimationFrame) instead of skipping rAF
//     callbacks: every rAF callback makes the browser produce a whole frame,
//     so this saved ~40% of total browser CPU at 30 fps on a 60 Hz screen
//   - the loop stops while the page is hidden or the canvas is scrolled out
//     of view, and re-reads the palette when <html data-theme> changes
//   - without `loop`, it only redraws on resize / theme change / invalidate()

/**
 * @typedef {object} Frame
 * @property {CanvasRenderingContext2D} ctx already scaled: draw in CSS pixels
 * @property {number} w CSS px
 * @property {number} h CSS px
 * @property {number} dpr backing-store scale in use
 * @property {number} hair line width of one device pixel (1 / dpr)
 * @property {number} t seconds since the first frame
 * @property {number} dt seconds since the last frame (capped at 0.1)
 * @property {import("./palette.js").Palette} palette
 */

/**
 * @typedef {object} SurfaceOptions
 * @property {boolean} [loop] redraw continuously (default false)
 * @property {number} [fps] frame-rate cap for the loop (default 60)
 * @property {number} [maxDpr] upper bound for the backing-store scale (default 2;
 *   1.5 keeps thin lines sharp and fills 44% fewer pixels than 2)
 */

/**
 * @typedef {object} Surface
 * @property {() => void} invalidate redraw on the next frame
 * @property {() => void} destroy stop and remove every listener
 */

/**
 * @param {HTMLCanvasElement} canvas
 * @param {(f: Frame) => void} draw
 * @param {SurfaceOptions} [options]
 * @returns {Surface}
 */
export function createSurface(canvas, draw, { loop = false, fps = 60, maxDpr = 2 } = {}) {
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) throw new Error("Canvas 2D unavailable");

  let w = 0, h = 0, dpr = 1;
  let palette = readPalette(canvas);
  let raf = 0;
  /** @type {ReturnType<typeof setTimeout> | 0} */
  let timer = 0;
  let last = 0;
  let start = -1;
  let dirty = true;
  let onScreen = true;
  const frameMs = 1000 / fps;
  const minGap = frameMs - 1; // 1 ms slack so 60 fps on a 60 Hz screen never skips
  const sleeps = fps < 50;    // low caps sleep between frames (see above)

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    w = r.width;
    h = r.height;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    dirty = true;
    schedule();
  };

  /** @param {number} now */
  const frame = (now) => {
    raf = 0;
    if (start < 0) start = last = now;
    const gap = now - last;
    if (loop && gap < minGap && !dirty) return schedule();
    const dt = Math.min(gap / 1000, 0.1);
    last = now;
    dirty = false;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    draw({ ctx, w, h, dpr, hair: 1 / dpr, t: (now - start) / 1000, dt, palette });
    if (loop) schedule(sleeps ? frameMs - (performance.now() - now) - 4 : 0);
  };

  const running = () => !document.hidden && onScreen && w > 0;

  /** @param {number} [wait] ms to sleep before asking for the frame */
  function schedule(wait = 0) {
    if (raf || timer || !running()) return;
    if (wait > 0) {
      timer = setTimeout(() => {
        timer = 0;
        if (!raf && running()) raf = requestAnimationFrame(frame);
      }, wait);
    } else raf = requestAnimationFrame(frame);
  }

  const halt = () => {
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    raf = timer = 0;
  };

  const resume = () => {
    last = performance.now(); // no giant dt after coming back
    dirty = true;
    schedule();
  };

  const onVisibility = () => (document.hidden ? halt() : resume());

  // Theme switches change data-theme on <html>; re-read colours then.
  const themeWatch = new MutationObserver(() => {
    palette = readPalette(canvas);
    dirty = true;
    schedule();
  });
  themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  const io = new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    if (onScreen) resume();
    else halt();
  });
  io.observe(canvas);

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  document.addEventListener("visibilitychange", onVisibility);
  resize();

  return {
    invalidate() {
      dirty = true;
      schedule();
    },
    destroy() {
      halt();
      ro.disconnect();
      io.disconnect();
      themeWatch.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    },
  };
}
