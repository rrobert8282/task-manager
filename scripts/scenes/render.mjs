// Writes one scene's frames to stdout:  node render.mjs list/ocean.mjs | asca_convert ...
import { canvas } from "./lib.mjs"

const scene = await import(new URL(process.argv[2], `file://${process.cwd()}/`).href)
for (let f = 0; f < scene.frames; f++) {
  const c = canvas()
  scene.draw(f / scene.frames, c)
  process.stdout.write(c.bytes())
}
