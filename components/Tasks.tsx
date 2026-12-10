"use client"

import { useState } from "react"
import type { ViewTask } from "@/client/outbox"
import { addTask, removeTask, setDone } from "@/client/store"
import type { TaskType } from "@/shared/types"
import Comments from "./Comments"
import { RuleHead } from "./gtfo"

const TYPES: TaskType[] = ["daily", "weekly", "date"]

export default function Tasks({ tasks, me }: { tasks: ViewTask[]; me: number }) {
  const mine = tasks.filter(t => t.owner === me && !t.is_shared)
  return (
    <div className="columns">
      {TYPES.map((type, i) => (
        <TaskList key={type} index={i + 1} title={type} tasks={mine.filter(t => t.task_type === type)} me={me} type={type} />
      ))}
      <TaskList index={4} title="shared" tasks={tasks.filter(t => t.is_shared)} me={me} shared />
    </div>
  )
}

export function TaskList({ index, title, tasks, me, type, shared, readOnly }: {
  index: number; title: string; tasks: ViewTask[]; me: number; type?: TaskType; shared?: boolean; readOnly?: boolean
}) {
  const done = tasks.filter(t => t.done).length
  return (
    <section className="panel">
      <RuleHead index={index} aside={`${done}/${tasks.length}`}>{title}</RuleHead>
      <ul className="tasks">
        {tasks.map(t => <TaskRow key={t.id} task={t} editable={!readOnly && (t.owner === me || t.is_shared)} mine={t.owner === me} />)}
      </ul>
      {!readOnly && <AddLine type={type} shared={!!shared} />}
    </section>
  )
}

function TaskRow({ task, editable, mine }: { task: ViewTask; editable: boolean; mine: boolean }) {
  const [open, setOpen] = useState(false)
  const check = task.done ? "[x]" : "[ ]"
  return (
    <li className="task" data-done={task.done || undefined} data-pending={task.pending || undefined}>
      <div className="task-line">
        {editable
          ? <button className="check" aria-label={task.done ? "Mark not done" : "Mark done"} onClick={() => setDone(task.id, !task.done)}>{check}</button>
          : <span className="check dim">{check}</span>}
        <span className="title" onClick={() => setOpen(!open)}>{task.title}</span>
        {task.repeats && <span className="dim" title="repeats">↻</span>}
        {task.is_private && <span className="dim" title="private">⌀</span>}
        {editable && <button className="x" aria-label="Delete" onClick={() => removeTask(task.id)}>×</button>}
      </div>
      {open && (
        <div className="task-more">
          {task.description && <span>{task.description}</span>}
          <span>
            {task.task_type}{task.due_date && ` · due ${task.due_date}`}{task.repeats && " · repeats"}
            {task.last_completed && ` · last done ${task.last_completed}`}{!mine && " · buddy's"}
          </span>
          {!task.pending && <Comments task={task.id} canWrite={!mine} />}
        </div>
      )}
    </li>
  )
}

function AddLine({ type, shared }: { type?: TaskType; shared: boolean }) {
  const [title, setTitle] = useState("")
  const [taskType, setTaskType] = useState<TaskType>(type ?? "daily")
  const [repeats, setRepeats] = useState(false)
  const [isPrivate, setPrivate] = useState(false)
  const [due, setDue] = useState("")

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    addTask({
      title: title.trim(), description: "", task_type: taskType, repeats: taskType !== "date" && repeats,
      due_date: taskType === "date" && due ? due : null, is_private: isPrivate, is_shared: shared,
    })
    setTitle("")
  }

  const flag = (label: string, on: boolean, toggle: () => void) =>
    <button type="button" className="flag" aria-pressed={on} onClick={toggle}>{on ? "[x]" : "[ ]"} {label}</button>

  return (
    <form className="add" onSubmit={submit}>
      <div className="row">
        <span className="prompt">&gt;</span>
        <input className="grow" placeholder={`new ${type ?? "shared"} task`} value={title} onChange={e => setTitle(e.target.value)} />
      </div>
      {title && (
        <div className="row">
          {!type && <button type="button" className="flag" onClick={() => setTaskType(TYPES[(TYPES.indexOf(taskType) + 1) % 3])}>‹{taskType}›</button>}
          {taskType === "date"
            ? <input type="date" value={due} onChange={e => setDue(e.target.value)} />
            : flag("repeat", repeats, () => setRepeats(!repeats))}
          {flag("private", isPrivate, () => setPrivate(!isPrivate))}
          <button type="submit" className="flag accent">↵ add</button>
        </div>
      )}
    </form>
  )
}
