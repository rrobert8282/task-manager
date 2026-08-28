import { useEffect, useState } from "react"
import "./theme.css"
import "./components.css"
import { spriteUrl } from "./theme"
import Store from "./Store"
import Buddy from "./Buddy"
import Auth from "./Auth"
import Profile from "./Profile"
import Column from "./components/Column"
import ColumnTabs from "./components/ColumnTabs"
import SectionLabel from "./components/SectionLabel"
import useTaskManager from "./hooks/useTaskManager"
import { formatRelativeTime } from "./utils/format"
import { COLUMNS, MOBILE_BREAKPOINT } from "./constants"

export default function App() {
  const {
    user, handleLogin, handleLogout,
    tasks, buddyTasks, buddySharedTasks,
    coins, setCoins,
    equippedSprites, lastSyncedTime,
    addTask, toggleDone, deleteTask,
  } = useTaskManager()

  const [showStore, setStore] = useState(false)
  const [activeColumnType, setActiveColumnType] = useState("daily")
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth <= MOBILE_BREAKPOINT : false
  )

  useEffect(() => {
    function handleResize() {
      setIsMobile(window.innerWidth <= MOBILE_BREAKPOINT)
    }
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  if (!user) return <Auth onLogin={handleLogin} />

  const byType = (type, shared) => tasks.filter(t => t.task_type === type && t.is_shared === shared)
  const cardSprite = equippedSprites.card_sprite ? spriteUrl(equippedSprites.card_sprite) : null
  const columnSprite = equippedSprites.column_sprite ? spriteUrl(equippedSprites.column_sprite) : null
  const bgOverlay = equippedSprites.bg_overlay_sprite ? spriteUrl(equippedSprites.bg_overlay_sprite) : null
  const visibleColumns = isMobile ? COLUMNS.filter(c => c.type === activeColumnType) : COLUMNS

  return (
    <div className="app-shell">
      {bgOverlay && (
        <div className="app-bg-overlay" style={{ backgroundImage: `url(${bgOverlay})` }} />
      )}

      <div className="app-content">

        <div className="app-header">
          <h1>Task Manager</h1>
          <div className="app-header-actions">
            {lastSyncedTime && (
              <span className="app-sync-time">Last synced {formatRelativeTime(lastSyncedTime)}</span>
            )}
            <span className="app-username">👤 {user.username}</span>
            <span className="app-coins">🪙 {coins}</span>
            <button className="app-btn" onClick={() => setStore(true)}>🛍️ Store</button>
            <button className="app-btn app-btn-signout" onClick={handleLogout}>Sign out</button>
          </div>
        </div>

        <Profile user={user} coins={coins} onCoinsUpdate={setCoins} />

        {/* My Tasks */}
        <SectionLabel icon="👤" label="My Tasks" />
        {isMobile && <ColumnTabs activeColumnType={activeColumnType} setActiveColumnType={setActiveColumnType} />}
        <div className="task-columns-row">
          {visibleColumns.map(col => (
            <Column key={col.type} col={col}
              tasks={byType(col.type, false)}
              onAdd={data => addTask({ ...data, is_shared: false })}
              onToggle={toggleDone}
              onDelete={deleteTask}
              columnSprite={columnSprite}
              cardSprite={cardSprite}
            />
          ))}
        </div>

        {/* Buddy Tasks */}
        <SectionLabel icon="👥" label="Buddy's Tasks" sublabel="read only" />
        <Buddy />
        <div className="task-columns-row">
          {visibleColumns.map(col => (
            <Column
              key={`buddy-${col.type}`}
              col={col}
              tasks={buddyTasks.filter(t => t.task_type === col.type)}
              onToggle={() => {}}
              onDelete={() => {}}
              readOnly
              columnSprite={columnSprite}
              cardSprite={cardSprite}
            />
          ))}
        </div>

        {/* Shared Tasks */}
        <SectionLabel icon="🤝" label="Shared Tasks" sublabel="visible to both you and your buddy" />
        <div className="task-columns-row no-margin">
          {visibleColumns.map(col => (
            <Column
              key={`shared-${col.type}`}
              col={col}
              tasks={[
                ...byType(col.type, true),
                ...buddySharedTasks.filter(t => t.task_type === col.type)
              ]}
              onAdd={data => addTask({ ...data, is_shared: true })}
              onToggle={toggleDone}
              onDelete={deleteTask}
              columnSprite={columnSprite}
              cardSprite={cardSprite}
            />
          ))}
        </div>

      </div>

      {showStore && (
        <Store coins={coins} onClose={() => setStore(false)} onCoinsUpdate={setCoins} />
      )}
    </div>
  )
}
