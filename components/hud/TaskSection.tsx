"use client"

import { useEffect, useState } from "react"
import type { ViewTask } from "@/client/outbox"
import { today } from "@/client/outbox"
import type { Dict } from "@/client/i18n"
import { useT } from "@/client/settings"
import { addTask, editTask, removeTask, setDone } from "@/client/store"
import type { TaskType } from "@/shared/types"
import Notes from "./Notes"
import "./TaskSection.css"

type Props = {
  index: number
  label: string
  tasks: ViewTask[]
  me: number
  type?: TaskType       // new tasks get this type; none = pick one
  shared?: boolean      // new tasks are shared
  readOnly?: boolean
  names?: Record<number, string>
}

// A module of task rows, styled after the gtfo-ui menu: "01 // TITLE ───── STATE".
export default function TaskSection({ index, label, tasks, me, type, shared = false, readOnly, names }: Props) {
  const done = tasks.filter(t => t.done).length
  return (
    <section className="tasks boot" style={{ "--i": index } as React.CSSProperties}>
      <h2 className="head"><span>{label}</span><span className="dim num">{done}/{tasks.length}</span></h2>
      <ol>
        {tasks.map((t, i) => (
          <Row key={t.id} n={i + 1} task={t} mine={t.owner === me} editable={!readOnly && (t.owner === me || t.is_shared)}
            who={t.owner !== me ? names?.[t.owner] : undefined} />
        ))}
      </ol>
      {!readOnly && <Add type={type} shared={shared} />}
    </section>
  )
}

function state(t: ViewTask, w: Dict["tasks"]) {
  if (t.pending) return [w.queued, "dim"]
  if (t.done) return [w.done, "accent"]
  if (t.due_date) return t.due_date < today() ? [w.late, "alert"] : [t.due_date.slice(5).replace("-", "."), ""]
  return [t.repeats ? "↻" : w.open, t.repeats ? "glyph" : "dim"]
}

function Row({ n, task, mine, editable, who }: { n: number; task: ViewTask; mine: boolean; editable: boolean; who?: string }) {
  const [open, setOpen] = useState(false)
  const [armed, setArmed] = useState(false) // delete takes two taps: safe on a phone
  const w = useT().tasks
  const [label, tone] = state(task, w)

  useEffect(() => {
    if (!armed) return
    const id = setTimeout(() => setArmed(false), 2500)
    return () => clearTimeout(id)
  }, [armed])
  return (
    <li className="task" data-done={task.done || undefined}>
      <div className="line">
        <button className="row main" disabled={!editable} onClick={() => setDone(task.id, !task.done)}
          aria-label={w.toggle(task.title, task.done)}>
          <span className="idx num">{String(n).padStart(2, "0")}</span>
          <span className="sep">//</span>
          <span className="name">{task.title}{who && <span className="dim"> · {who}</span>}{task.is_private && <span className="glyph"> ⌀</span>}</span>
          <span className="rule" />
          <span className={`state ${tone}`}>{label}</span>
        </button>
        <button className="icon" aria-expanded={open} aria-label={w.details} onClick={() => setOpen(!open)}>{open ? "−" : "+"}</button>
        {editable && (
          <button className="icon del" data-armed={armed || undefined} aria-label={armed ? w.confirmDelete : w.delete}
            onClick={() => armed ? removeTask(task.id) : setArmed(true)}>{armed ? w.del : "×"}</button>
        )}
      </div>
      {open && (
        <div className="detail">
          {editable ? <Description task={task} /> : task.description && <p>{task.description}</p>}
          <p className="dim">
            {w.types[task.task_type]}{task.repeats && ` · ${w.repeats}`}{task.due_date && ` · ${w.due(task.due_date)}`}
            {task.last_completed && ` · ${w.last(task.last_completed)}`}
          </p>
          {!task.pending && <Notes task={task.id} canWrite={!mine} />}
        </div>
      )}
    </li>
  )
}

// Saved on Enter or when the field loses focus, only if it changed.
function Description({ task }: { task: ViewTask }) {
  const [text, setText] = useState(task.description)
  const w = useT().tasks
  useEffect(() => setText(task.description), [task.description])

  function save() {
    if (text.trim() !== task.description) editTask(task.id, text.trim())
  }

  return (
    <form onSubmit={e => { e.preventDefault(); save() }}>
      <input placeholder={w.describe} maxLength={1000} value={text} onChange={e => setText(e.target.value)} onBlur={save}
        onKeyDown={e => e.key === "Escape" && setText(task.description)} />
    </form>
  )
}

const TYPES: TaskType[] = ["daily", "weekly", "date"]

function Add({ type, shared }: { type?: TaskType; shared: boolean }) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [taskType, setTaskType] = useState<TaskType>(type ?? "daily")
  const [repeats, setRepeats] = useState(false)
  const [isPrivate, setPrivate] = useState(false)
  const [due, setDue] = useState("")
  const w = useT().tasks

  if (!open) return <button className="cmd add-open" onClick={() => setOpen(true)}>{w.add}</button>

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return setOpen(false)
    addTask({
      title: title.trim(), description: description.trim(), task_type: taskType, repeats: taskType !== "date" && repeats,
      due_date: taskType === "date" && due ? due : null, is_private: isPrivate, is_shared: shared,
    })
    setTitle("")
    setDescription("")
  }

  const flag = (label: string, on: boolean, toggle: () => void) =>
    <button type="button" className="cmd" aria-pressed={on} onClick={toggle}>[{on ? "x" : " "}] {label}</button>

  return (
    <form className="add" onSubmit={submit}>
      <input autoFocus placeholder={w.newTask(shared ? w.sharedTask : w.types[type ?? taskType])} value={title} onChange={e => setTitle(e.target.value)}
        onKeyDown={e => e.key === "Escape" && setOpen(false)} />
      <input placeholder={w.description} maxLength={1000} value={description} onChange={e => setDescription(e.target.value)}
        onKeyDown={e => e.key === "Escape" && setOpen(false)} />
      <div className="flags">
        {!type && <button type="button" className="cmd" onClick={() => setTaskType(TYPES[(TYPES.indexOf(taskType) + 1) % 3])}>‹ {w.types[taskType]} ›</button>}
        {taskType === "date" ? <input type="date" value={due} onChange={e => setDue(e.target.value)} /> : flag(w.repeat, repeats, () => setRepeats(!repeats))}
        {flag(w.private, isPrivate, () => setPrivate(!isPrivate))}
        <button type="submit" className="cmd" data-tone="accent">{w.submit}</button>
        <button type="button" className="cmd" onClick={() => setOpen(false)}>{w.cancel}</button>
      </div>
    </form>
  )
}
