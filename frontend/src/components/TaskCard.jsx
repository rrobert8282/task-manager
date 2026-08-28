import TaskComments from "../TaskComments"

export default function TaskCard({ task, onToggle, onDelete, readOnly = false, cardSprite = null }) {
  return (
    <div className={`task-card${task.done ? " is-done" : ""}`}>
      {cardSprite && <img src={cardSprite} alt="" className="task-card-sprite" />}

      <div className="task-card-row">
        <div style={{ flex: 1 }}>
          <p className={`task-card-title${task.done ? " is-done" : ""}`}>
            {task.is_private ? "🔒 " : ""}{task.title}
          </p>
          {task.description && <p className="task-card-desc">{task.description}</p>}
          {task.due_date && <p className="task-card-meta">📅 {task.due_date}</p>}
          {(task.task_type === "daily" || task.task_type === "weekly") && (
            <p className="task-card-meta">
              {task.repeats ? `🔁 repeats ${task.task_type}` : "one-time"}
            </p>
          )}
        </div>
        {!readOnly && !task._pending && (
          <div className="task-card-actions">
            {!task.done && (
              <button className="task-btn" onClick={() => onToggle(task)}>Done</button>
            )}
            <button
              className="task-btn task-btn-delete"
              onClick={async () => {
                try {
                  await onDelete(task.id)
                } catch (error) {
                  console.error("Failed to delete task", error)
                }
              }}
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {task._pending ? (
        <p className="task-card-pending">⏳ Pending sync</p>
      ) : (
        <TaskComments taskId={task.id} canComment={readOnly} />
      )}
    </div>
  )
}
