"use client"

import { drawBars } from "gtfo-engine"
import type { ViewTask } from "@/client/outbox"
import { today } from "@/client/outbox"
import { Canvas, Meter, Readout, RuleHead } from "./gtfo"

const DAYS = 14

// Tasks keep only their last completion, so this counts last completions per day.
function lastDone(tasks: ViewTask[]) {
  const days = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (DAYS - 1 - i))
    return d.toLocaleDateString("en-CA")
  })
  return { days, counts: days.map(day => tasks.filter(t => t.last_completed === day).length) }
}

export default function Stats({ tasks, coins }: { tasks: ViewTask[]; coins: number }) {
  const daily = tasks.filter(t => t.task_type === "daily")
  const doneToday = daily.filter(t => t.done).length
  const { days, counts } = lastDone(tasks)

  return (
    <div className="columns">
      <section className="panel" style={{ display: "grid", gap: 12 }}>
        <RuleHead index={1} aside={today()}>today</RuleHead>
        <Meter value={daily.length ? doneToday / daily.length : 0} segments={daily.length || 10} />
        <Readout rows={[
          ["daily done", `${doneToday}/${daily.length}`],
          ["weekly done", `${tasks.filter(t => t.task_type === "weekly" && t.done).length}/${tasks.filter(t => t.task_type === "weekly").length}`],
          ["repeating", tasks.filter(t => t.repeats).length],
          ["coins", coins],
        ]} />
      </section>
      <section className="panel">
        <RuleHead index={2} aside={`${DAYS} days`}>last done</RuleHead>
        <Canvas label="Tasks last completed per day" height={160} redraw={counts.join()}
          draw={({ ctx, w, h, palette }) => drawBars(ctx, { x: 0, y: 0, w, h }, counts, {
            xLabel: i => ((DAYS - 1 - i) % 2 === 0 ? days[i].slice(8) : ""),
            format: String,
            selected: DAYS - 1,
            caption: "tasks",
          }, palette)} />
      </section>
    </div>
  )
}
