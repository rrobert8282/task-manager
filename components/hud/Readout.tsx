"use client"

import { drawBars } from "gtfo-engine"
import type { ViewTask } from "@/client/outbox"
import { useT } from "@/client/settings"
import { Canvas, Meter } from "../gtfo"
import "./Readout.css"

const DAYS = 14

type Props = { user: string; coins: number; progress: number; due: number; scene: string; mine: ViewTask[] }

// Bottom left: the day in numbers, and the last two weeks drawn by gtfo-engine.
export default function Readout({ user, coins, progress, due, scene, mine }: Props) {
  const t = useT()
  const days = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (DAYS - 1 - i))
    return d.toLocaleDateString("en-CA")
  })
  const counts = days.map(day => mine.filter(t => t.last_completed === day).length) // last completion per task

  return (
    <section className="readout boot" style={{ "--i": 8 } as React.CSSProperties}>
      <dl>
        <dt>{t.readout.user}</dt><dd>// {user}</dd>
        <dt>{t.readout.coins}</dt><dd className="num">// {coins}</dd>
        <dt>{t.readout.today}</dt><dd className="num">// {Math.round(progress * due)}/{due}</dd>
        <dt>{t.readout.scene}</dt><dd>// {t.items[scene]}</dd>
      </dl>
      <Meter value={progress} segments={20} />
      <Canvas label={t.readout.chart} height={90} redraw={counts.join() + t.name}
        draw={({ ctx, w, h, palette }) => drawBars(ctx, { x: 0, y: 0, w, h }, counts, {
          xLabel: i => (i % 7 === 0 ? days[i].slice(5).replace("-", ".") : ""),
          format: t.readout.perDay,
          selected: DAYS - 1,
          caption: t.readout.caption.toUpperCase(),
        }, palette)} />
    </section>
  )
}
