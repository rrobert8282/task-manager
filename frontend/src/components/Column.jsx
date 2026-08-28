import AddTaskForm from "./AddTaskForm"
import TaskCard from "./TaskCard"

export default function Column({ col, tasks, onAdd, onToggle, onDelete, readOnly = false, columnSprite = null, cardSprite = null }) {
  return (
    <div className="task-column">
      {columnSprite && (
        <div className="task-column-banner">
          <img src={columnSprite} alt="" />
        </div>
      )}
      <h2 className="task-column-title">
        {col.icon} {col.label}
        <span className="task-column-count">{tasks.length}</span>
      </h2>
      {tasks.map(task => (
        <TaskCard
          key={task.id}
          task={task}
          onToggle={onToggle}
          onDelete={onDelete}
          readOnly={readOnly}
          cardSprite={cardSprite}
        />
      ))}
      {tasks.length === 0 && (
        <p className="task-column-empty">{readOnly ? "Nothing here yet" : "No tasks yet"}</p>
      )}
      {!readOnly && <AddTaskForm columnType={col.type} onAdd={onAdd} />}
    </div>
  )
}
