// gtfo-engine: vector/holographic UI on Canvas 2D with hand-written 3D math.
// No dependencies, no build step: plain ES modules with generated types.

// math
export * from "./math/mat4.js";
export { clamp, lerp, unlerp, smoothstep, easeOutCubic, easeInOutCubic, damp } from "./math/scalar.js";
export { mulberry32, randomUnit } from "./math/random.js";

// canvas
export { createSurface } from "./canvas/surface.js";
export { readPalette, rgba, ramp, font, FONT_FAMILY, FALLBACK_PALETTE } from "./canvas/palette.js";
export { brackets, ruler, tickRing, leader, dashedH } from "./canvas/primitives.js";
export * as draw from "./canvas/primitives.js";
export { TraceRenderer, decimate } from "./canvas/trace.js";
export { niceMax, barPlot, barAt, drawBars, drawLine } from "./canvas/charts.js";

// data
export { Ring } from "./data/ring.js";

// 3D graphs: generate, project, draw
export { bit, nearestEdges, sweepOrder, createGraph } from "./geometry/graph.js";
export { sampleEllipsoids } from "./geometry/ellipsoids.js";
export { projectPoints } from "./render/project.js";
export { GraphRenderer } from "./render/GraphRenderer.js";
export { Pulses } from "./render/Pulses.js";
export { Overlay } from "./render/Overlay.js";

// Types, for TypeScript users:  import type { Frame, Palette } from "gtfo-engine";
/** @typedef {import("./math/mat4.js").Mat4} Mat4 */
/** @typedef {import("./math/mat4.js").Vec3} Vec3 */
/** @typedef {import("./canvas/surface.js").Frame} Frame */
/** @typedef {import("./canvas/surface.js").Surface} Surface */
/** @typedef {import("./canvas/surface.js").SurfaceOptions} SurfaceOptions */
/** @typedef {import("./canvas/palette.js").Palette} Palette */
/** @typedef {import("./canvas/primitives.js").RulerOptions} RulerOptions */
/** @typedef {import("./canvas/trace.js").Rect} Rect */
/** @typedef {import("./canvas/trace.js").Series} Series */
/** @typedef {import("./canvas/trace.js").Threshold} Threshold */
/** @typedef {import("./canvas/trace.js").TraceOptions} TraceOptions */
/** @typedef {import("./canvas/charts.js").BarOptions} BarOptions */
/** @typedef {import("./canvas/charts.js").LinePoint} LinePoint */
/** @typedef {import("./canvas/charts.js").LineOptions} LineOptions */
/** @typedef {import("./render/project.js").Viewport} Viewport */
/** @typedef {import("./geometry/graph.js").Graph} Graph */
/** @typedef {import("./geometry/ellipsoids.js").Ellipsoid} Ellipsoid */
/** @typedef {import("./render/GraphRenderer.js").GraphRendererOptions} GraphRendererOptions */
/** @typedef {import("./render/GraphRenderer.js").GraphRenderState} GraphRenderState */
/** @typedef {import("./render/Pulses.js").PulsesOptions} PulsesOptions */
/** @typedef {import("./render/Overlay.js").OverlayOptions} OverlayOptions */
/** @typedef {import("./render/Overlay.js").OverlayFrame} OverlayFrame */
