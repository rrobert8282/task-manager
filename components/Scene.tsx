"use client"

import { createSurface } from "gtfo-engine"
import { useEffect, useRef } from "react"
import { openAsca, type Asca } from "@/client/asca"
import { LIVE } from "@/client/vector"
import { item } from "@/shared/catalog"
import "./Scene.css"

// The scene behind the HUD: baked ASCII, a live vector scene, or one over the other.
// What it shows is the user's day:
//   progress 0..1  dim and slow  ->  bright and lively
//   overdue        the bottom of the scene turns to the alert colour
//   cheer          a task was just done: a bright flash and a burst of speed
const files = new Map<string, Promise<Asca>>()
const load = (key: string) => {
  if (!files.has(key)) files.set(key, fetch(`/scenes/${key}.asca`).then(r => r.arrayBuffer()).then(openAsca))
  return files.get(key)!
}

const BURST = 2500
const GLOW = 1.8 // overall brightness: phones in dim light need it
const light = (progress: number) => Math.min(1, GLOW * (0.4 + 0.6 * progress))
const hex = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).join(", ")

export default function Scene({ scene, progress, overdue, cheer = 0 }: { scene: string; progress: number; overdue: boolean; cheer?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const live = useRef<HTMLCanvasElement>(null)
  const burstUntil = useRef(0)
  const mood = useRef({ progress, overdue })
  const redraw = useRef(() => {})
  mood.current = { progress, overdue }

  useEffect(() => { redraw.current() }, [progress, overdue])
  useEffect(() => {
    if (!cheer) return
    burstUntil.current = performance.now() + BURST
    for (const c of [ref.current, live.current]) c?.animate([{ filter: "brightness(2)" }, { filter: "brightness(1)" }], { duration: BURST, easing: "ease-out" })
  }, [cheer])

  // Playback speed: livelier as the day fills up, and a burst after each task done.
  const pace = () => {
    const burst = Math.max(0, burstUntil.current - performance.now()) / BURST
    return (0.45 + 0.8 * mood.current.progress) * (1 + 2.5 * burst)
  }
  const { style, colors } = item(scene) ?? {}

  // Vector scenes: gtfo-engine draws in the scene's colours, the alert colour when overdue.
  useEffect(() => {
    const make = LIVE[scene]
    if (!colors || !make) return
    const canvas = live.current!
    const alert = getComputedStyle(canvas).getPropertyValue("--alert-rgb").trim()
    const draw = make({ fg: hex(colors[0]), accent: overdue ? alert : hex(colors[1]) })
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    const surface = createSurface(canvas, f => draw(f, still ? 3 : f.dt * pace()), { loop: !still, fps: 30, maxDpr: 1.5 })
    return () => surface.destroy()
  }, [scene, overdue])

  useEffect(() => {
    if (!colors || style === "vector") return
    const canvas = ref.current!
    const ctx = canvas.getContext("2d")!
    let anim: Asca | null = null, timer = 0, stopped = false
    let cell = 0, ox = 0, oy = 0, tint: CanvasGradient

    // Fit the grid's height to the canvas (cells are 1:2); the black field hides the sides.
    // Narrow boxes show at least 60% of the width, cropped around the subject (right of centre).
    let w = 0, h = 0
    function layout() {
      if (!anim) return
      const dpr = Math.min(devicePixelRatio, 1.5)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      cell = Math.min(h / anim.rows / 2, w / anim.cols / 0.6)
      const anchor = cell * anim.cols > w ? 0.62 : 0.5
      ox = w / 2 - cell * anim.cols * anchor
      oy = (h - cell * 2 * anim.rows) / 2
      ctx.font = `${cell * 1.7}px "JetBrains Mono", ui-monospace, monospace`
      ctx.textBaseline = "top"
      full()
    }

    function full() {
      if (!anim) return
      const alert = getComputedStyle(canvas).getPropertyValue("--alert").trim() || "#e24e3c"
      tint = ctx.createLinearGradient(0, oy, 0, oy + cell * 2 * anim.rows)
      tint.addColorStop(0, colors![0])
      tint.addColorStop(1, mood.current.overdue ? alert : colors![1])
      ctx.clearRect(0, 0, w, h)
      cells(anim.grid.keys())
    }

    function cells(list: Iterable<number>) {
      const a = anim!, top = a.ramp.length - 1, glow = light(mood.current.progress)
      ctx.fillStyle = tint
      for (const i of list) {
        const x = ox + (i % a.cols) * cell, y = oy + Math.floor(i / a.cols) * cell * 2
        ctx.clearRect(x, y, cell, cell * 2)
        const g = a.grid[i]
        if (g === 0 || g > top) continue
        ctx.globalAlpha = Math.min(1, glow * (0.6 + 0.4 * g / top))
        ctx.fillText(a.ramp[g], x, y)
      }
      ctx.globalAlpha = 1
    }

    function tick() {
      if (stopped || !anim) return
      if (document.visibilityState === "visible") cells(anim.next())
      timer = window.setTimeout(tick, 1000 / (anim.fps * pace()))
    }

    load(scene).then(a => {
      if (stopped) return
      anim = a
      a.next()
      layout()
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) tick()
    })
    redraw.current = full
    const resized = new ResizeObserver(layout)
    resized.observe(canvas)
    return () => {
      stopped = true
      redraw.current = () => {} // or the next progress change repaints this scene's last frame
      clearTimeout(timer)
      resized.disconnect()
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
  }, [scene])

  return <>
    <canvas ref={ref} className="scene" aria-hidden="true" />
    {LIVE[scene] && <canvas key={scene} ref={live} className="scene" style={{ opacity: light(progress) }} aria-hidden="true" />}
  </>
}
