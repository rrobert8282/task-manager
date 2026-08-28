import { useState } from "react"

export default function AddTaskForm({ columnType, onAdd }) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState("")
  const [desc, setDesc] = useState("")
  const [repeats, setRepeats] = useState(false)
  const [dueDate, setDueDate] = useState("")
  const [isPrivate, setPrivate] = useState(false)

  async function submit() {
    if (!title.trim()) return
    await onAdd({ title, description: desc, task_type: columnType, repeats, due_date: dueDate || null, is_private: isPrivate })
    setTitle(""); setDesc(""); setRepeats(false); setDueDate(""); setPrivate(false); setOpen(false)
  }

  if (!open) return (
    <button className="add-task-toggle" onClick={() => setOpen(true)}>+ Add task</button>
  )

  return (
    <div className="add-task-form">
      <input className="add-task-input" placeholder="Task title" value={title} onChange={e => setTitle(e.target.value)} />
      <input className="add-task-input" placeholder="Description (optional)" value={desc} onChange={e => setDesc(e.target.value)} />
      {columnType === "date" && (
        <input className="add-task-input" type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
      )}
      {(columnType === "daily" || columnType === "weekly") && (
        <label className="add-task-checkbox-label">
          <input type="checkbox" checked={repeats} onChange={e => setRepeats(e.target.checked)} />
          {columnType === "daily" ? "Repeats daily" : "Repeats weekly"}
        </label>
      )}
      <label className="add-task-checkbox-label private">
        <input type="checkbox" checked={isPrivate} onChange={e => setPrivate(e.target.checked)} />
        Private 🔒
      </label>
      <div className="add-task-actions">
        <button onClick={submit}>Add</button>
        <button onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </div>
  )
}
