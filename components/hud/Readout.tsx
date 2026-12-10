"use client"

import { drawBars } from "gtfo-engine"
import type { ViewTask } from "@/client/outbox"
import { item } from "@/shared/catalog"
import { Canvas, Meter } from "../gtfo"
import "./Readout.css"

const DAYS = 14

type Props = { user: string; coins: number; progress: number; due: number; scene: string; mine: ViewTask[] }

// Bottom left: the day in numbers, and the last two weeks drawn by gtfo-engine.
export default function Readout({ user, coins, progress, due, scene, mine }: Props) {
  const days = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (DAYS - 1 - i))
    return d.toLocaleDateString("en-CA")
  })
  const counts = days.map(day => mine.filter(t => t.last_completed === day).length) // last completion per task

  return (
    <section className="readout boot" style={{ "--i": 8 } as React.CSSProperties}>
      <dl>
        <dt>user</dt><dd>// {user}</dd>
        <dt>coins</dt><dd className="num">// {coins}</dd>
        <dt>today</dt><dd className="num">// {Math.round(progress * due)}/{due}</dd>
        <dt>scene</dt><dd>// {item(scene)?.name}</dd>
      </dl>
      <Meter value={progress} segments={20} />
      <Canvas label="Tasks last completed per day, last two weeks" height={90} redraw={counts.join()}
        draw={({ ctx, w, h, palette }) => drawBars(ctx, { x: 0, y: 0, w, h }, counts, {
          xLabel: i => (i % 7 === 0 ? days[i].slice(5).replace("-", ".") : ""),
          format: v => `${v} today`,
          selected: DAYS - 1,
          caption: "last done // 14d",
        }, palette)} />
    </section>
  )
}
