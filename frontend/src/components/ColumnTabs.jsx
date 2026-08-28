import { COLUMNS } from "../constants"

export default function ColumnTabs({ activeColumnType, setActiveColumnType }) {
  return (
    <div className="column-tabs">
      {COLUMNS.map(col => (
        <button
          key={col.type}
          className={`column-tab${activeColumnType === col.type ? " active" : ""}`}
          onClick={() => setActiveColumnType(col.type)}
        >
          {col.icon} {col.label}
        </button>
      ))}
    </div>
  )
}
