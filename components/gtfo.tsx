"use client"

// Pieces adapted from the GTFO UI (roboarm/gtfo). Styles are in app/globals.css.
import { createSurface, type Frame } from "gtfo-engine"
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react"

/** `01 // LABEL ─────── aside` */
export function RuleHead({ index, children, aside }: { index: number; children: ReactNode; aside?: ReactNode }) {
  return (
    <h2 className="g-rule">
      <span className="idx">{String(index).padStart(2, "0")}</span>
      <span className="sep">{"//"}</span>
      <span>{children}</span>
      {aside !== undefined && <span className="aside">{aside}</span>}
    </h2>
  )
}

export function Button({ variant, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "danger" }) {
  return <button type="button" {...rest} className={`g-btn ${rest.className ?? ""}`} data-variant={variant} />
}

export function Meter({ value, segments = 10 }: { value: number; segments?: number }) {
  const on = Math.round(Math.max(0, Math.min(1, value)) * segments)
  return (
    <div className="g-meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}>
      {Array.from({ length: segments }, (_, i) => <i key={i} data-on={i < on ? "" : undefined} />)}
    </div>
  )
}

export function Readout({ rows }: { rows: [ReactNode, ReactNode][] }) {
  return (
    <dl className="g-readout">
      {rows.map(([k, v], i) => <div key={i} style={{ display: "contents" }}><dt>{k}</dt><dd>{v}</dd></div>)}
    </dl>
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
