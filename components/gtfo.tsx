"use client"

// Pieces adapted from gtfo-ui: a segmented meter and a canvas drawn by gtfo-engine.
import { createSurface, type Frame } from "gtfo-engine"
import { useEffect, useRef } from "react"
import "./gtfo.css"

export function Meter({ value, segments = 10 }: { value: number; segments?: number }) {
  const on = Math.round(Math.max(0, Math.min(1, value)) * segments)
  return (
    <div className="g-meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}>
      {Array.from({ length: segments }, (_, i) => <i key={i} data-on={i < on ? "" : undefined} />)}
    </div>
  )
}

/** A canvas drawn by gtfo-engine. Redraws on resize, theme change, or when `redraw` changes. */
export function Canvas({ draw, redraw, label, height }: { draw: (f: Frame) => void; redraw?: unknown; label: string; height: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const drawRef = useRef(draw)
  drawRef.current = draw
  const surface = useRef<ReturnType<typeof createSurface>>(null)

  useEffect(() => {
    const s = createSurface(ref.current!, f => drawRef.current(f), {})
    surface.current = s
    return () => s.destroy()
  }, [])
  useEffect(() => surface.current?.invalidate(), [redraw])

  return <canvas ref={ref} className="g-canvas" style={{ height }} role="img" aria-label={label} />
}
