# gtfo-engine

Vector/holographic UI on Canvas 2D with hand-written 3D math. Plain ES modules,
**no dependencies and no build step**; TypeScript types are generated into
`types/` and committed.

Used by:

| Project | Uses |
|---|---|
| [`../gtfo-ui`](../gtfo-ui) | surface, mat4, graph generation, GraphRenderer, Pulses, Overlay |
| [`../../roboarm`](../../roboarm) | surface, mat4, projection, palette, Ring, TraceRenderer, charts, primitives |
| [`../gtfo-oled-328p`](../gtfo-oled-328p) | graph generation, offline (bakes the brain into a C header) |

## Using it in another project

The engine isn't published; link it by path:

```jsonc
// package.json
"dependencies": { "gtfo-engine": "file:../gtfo/gtfo-engine" }   // path from your project
```

```js
import { createSurface, lookAt, perspective, multiply, GraphRenderer } from "gtfo-engine";
import type { Frame, Palette } from "gtfo-engine"; // TypeScript
```

- **Vite**: works as is.
- **Next.js (Turbopack)**: Turbopack won't follow a symlink out of the project
  unless told; see `roboarm/next.config.ts` (`experimental.turbopackAdditionalRoots`).
- **Node scripts**: works as is (`gtfo-oled-328p/tools/gen.mjs`).

## What's in it

| Module | |
|---|---|
| `math/mat4.js` | column-major `Float32Array` matrices: `identity`, `multiply(a, b, out?)`, `chain`, `translation`, `scaling`, `rotationX/Y/Z`, `perspective`, `lookAt`, `transformPoint` |
| `math/scalar.js` | `clamp`, `lerp`, `unlerp`, `smoothstep`, `damp`, easings |
| `math/random.js` | `mulberry32` seeded RNG, `randomUnit` |
| `canvas/surface.js` | `createSurface(canvas, draw, { loop, fps, maxDpr })`: sized to its CSS box, DPR-aware, pauses when hidden / off screen, re-reads the palette on theme change. `Frame.hair` = one device pixel |
| `canvas/palette.js` | `readPalette()` from `--bg --fg-rgb --accent-rgb --alert-rgb`, `rgba`, `ramp`, `font` |
| `canvas/primitives.js` | `brackets`, `ruler`, `tickRing`, `leader`, `dashedH` (also as `draw.*`) |
| `canvas/trace.js` | `TraceRenderer` live scrolling traces, `decimate` (min/max per pixel column) |
| `canvas/charts.js` | `drawBars`, `drawLine`, `barAt`, `niceMax` |
| `data/ring.js` | `Ring` fixed-size sample buffer |
| `geometry/ellipsoids.js` | `sampleEllipsoids`: hollow point shells from a list of blobs |
| `geometry/graph.js` | `nearestEdges` (spatial-hash k-nearest), `sweepOrder`, `createGraph`, `bit` |
| `render/project.js` | `projectPoints(mvp, xyz, n, outXY, outDepth, view)` |
| `render/GraphRenderer.js` | depth-cued, brightness-batched points + edges with group highlights |
| `render/Pulses.js` | signals random-walking a graph |
| `render/Overlay.js` | orbit ring, axis, yaw marker, frame brackets, corner labels, leader callout |

### The graph

Every graph renderer draws the same flat structure (it maps 1:1 to C arrays):

```
count, positions (Float32 xyz), groups (Uint8, 0..31), edges (Uint32 pairs),
edgeWeight, edgeLength, adjStart/adjEdges (compact adjacency), reveal, groupNodes
```

`createGraph({ positions, groups, edges, weights?, reveal? })` builds it.

## Performance notes (measured)

- `createSurface` **sleeps between frames** below 50 fps (setTimeout, then one
  rAF) instead of skipping rAF callbacks; each rAF callback costs the browser a
  whole frame. ~40% less total browser CPU at 30 fps on a 60 Hz screen.
- Draw thin lines `hair` wide (one device pixel): Skia's hairline path is much
  faster than 1.5 px strokes. A third less CPU on a 2500-edge graph.
- Batch by brightness: one path + one stroke per alpha step, never per line.

## Developing

```bash
npm install
npm test          # vitest
npm run types     # regenerate types/ after changing a signature (commit the result)
npm run check     # type-check the JSDoc + tests
```
