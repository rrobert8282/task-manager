"use client"

import { createSurface } from "gtfo-engine"
import { useEffect, useRef } from "react"
import { openAsca } from "@/client/asca"
import { asciiLayer, type Tint } from "@/client/ascii"
import { brighten, colors as paletteColors, mix, rgb } from "@/client/look"
import { useSettings, useT } from "@/client/settings"
import { LIVE, area } from "@/client/vector"
import { item } from "@/shared/catalog"
import "./Scene.css"

// The scene behind the HUD: baked ASCII, a live vector scene, or one over the other.
// What it shows is the user's day:
//   progress 0..1  dim and slow  ->  bright and lively
//   overdue        the bottom of the scene turns to the alert colour
//   cheer          a task was just done: a bright flash and a burst of speed
//   muted          offline: washed-out colours
// Scene brightness (settings) scales it all, and 0 turns it off: nothing runs.
const files = new Map<string, Promise<ArrayBuffer>>()
const load = (key: string) => {
  if (!files.has(key)) files.set(key, fetch(`/scenes/${key}.asca`).then(r => r.arrayBuffer()))
  return files.get(key)!
}

const BURST = 2500
const GLOW = 1.8 // phones in dim light need it
const light = (progress: number, level: number) => Math.min(1, GLOW * level * (0.4 + 0.6 * progress))
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches

type Props = { scene: string; palette: string; progress: number; overdue: boolean; muted?: boolean; cheer?: number; sample?: boolean }

export default function Scene({ scene, palette, progress, overdue, muted = false, cheer = 0, sample = false }: Props) {
  const settings = useSettings()
  const words = useT().scene
  const box = useRef<HTMLDivElement>(null)
  const base = useRef<HTMLCanvasElement>(null)
  const live = useRef<HTMLCanvasElement>(null)
  const layer = useRef<ReturnType<typeof asciiLayer>>(null)
  const burstUntil = useRef(0)
  const pace = useRef<() => number>(() => 1)

  const { style, colors } = item(scene) ?? {}
  const level = settings.scene / 50
  const on = !!colors && level > 0
  const ascii = on && style !== "vector"
  const vector = on && !!LIVE[scene]

  // Inks: darker on light backgrounds, greyer offline, pushed to full contrast above brightness 50.
  const { bg, alert } = paletteColors(palette, settings)
  const ink = (c: number[]) => {
    const shade = settings.mode === "light" ? mix(c, [0, 0, 0], 0.45) : c
    const grey = (shade[0] + shade[1] + shade[2]) / 3
    return brighten(muted ? mix(shade, [grey, grey, grey], 0.7) : shade, bg, settings.mode, Math.max(50, settings.scene))
  }
  const top = colors ? ink(rgb(colors[0])) : bg
  const bottom = overdue ? alert : colors ? ink(rgb(colors[1])) : bg
  const tint = useRef<Tint>(null!)
  tint.current = { bg: `rgb(${bg})`, top, bottom, alpha: g => Math.min(1, light(progress, level) * (0.6 + 0.4 * g)) }

  // Playback speed: livelier as the day fills up, and a burst after each task done.
  pace.current = () => (0.45 + 0.8 * progress) * (1 + 2.5 * Math.max(0, burstUntil.current - performance.now()) / BURST)

  useEffect(() => { layer.current?.paint(tint.current) }, [`${bg}${top}${bottom}`, progress, level])
  useEffect(() => {
    if (!cheer) return
    burstUntil.current = performance.now() + BURST
    for (const c of [base.current, live.current]) c?.animate([{ filter: "brightness(2)" }, { filter: "brightness(1)" }], { duration: BURST, easing: "ease-out" })
  }, [cheer])

  // ASCII: its own timer, or stepped by the vector loop when there is one (one frame for both).
  useEffect(() => {
    if (!ascii) return
    const holder = box.current!, canvas = base.current!
    const resized = new ResizeObserver(() => layer.current?.fit(holder))
    let stopped = false, timer = 0

    function tick() {
      timer = 0
      if (stopped || document.hidden || !layer.current) return
      layer.current.step()
      timer = window.setTimeout(tick, 1000 / (layer.current.fps * pace.current()))
    }
    const shown = () => !document.hidden && !timer && tick()

    load(scene).then(buffer => {
      if (stopped) return
      const anim = openAsca(buffer)
      anim.next()
      layer.current = asciiLayer(canvas, anim)
      layer.current.paint(tint.current)
      resized.observe(holder)
      if (!vector && !still()) {
        tick()
        document.addEventListener("visibilitychange", shown)
      }
    })
    return () => {
      stopped = true
      clearTimeout(timer)
      resized.disconnect()
      document.removeEventListener("visibilitychange", shown)
      layer.current = null
    }
  }, [scene, ascii, vector])

  // Vector: gtfo-engine at 30 fps, in the scene's inks, on a canvas only as big as what it draws.
  useEffect(() => {
    if (!vector) return
    const draw = LIVE[scene]({ fg: top.join(", "), accent: bottom.join(", ") }, words)
    const holder = box.current!, canvas = live.current!
    const frozen = still()
    let due = 0, w = 0, h = 0, at: ReturnType<typeof area>
    const place = () => {
      w = holder.clientWidth
      h = holder.clientHeight
      at = area(scene, w, h)
      Object.assign(canvas.style, { left: `${at.x}px`, top: `${at.y}px`, width: `${at.w}px`, height: `${at.h}px` })
    }
    place()
    const resized = new ResizeObserver(place)
    resized.observe(holder)
    const surface = createSurface(canvas, f => {
      const dt = f.dt * pace.current()
      f.ctx.translate(-at.x, -at.y)
      draw({ ...f, w, h }, frozen ? 3 : dt)
      const ascii = layer.current
      if (ascii && !frozen && (due += dt * ascii.fps) >= 1) {
        ascii.step()
        due = Math.min(due - 1, 1)
      }
    }, { loop: !frozen, fps: 30, maxDpr: 1.5 })
    return () => {
      resized.disconnect()
      surface.destroy()
    }
  }, [scene, vector, `${top}${bottom}`, words])

  return (
    <div ref={box} className={sample ? "scene sample" : "scene"} aria-hidden="true">
      {ascii && <canvas key={scene} ref={base} width={0} height={0} />}
      {vector && <canvas key={`${scene}-live`} ref={live} className="live" style={{ opacity: light(progress, level) }} />}
    </div>
  )
}
