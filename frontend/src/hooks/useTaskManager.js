import { useEffect, useState } from "react"
import axios from "axios"
import { applyTheme, loadFonts } from "../theme"
import { API, warmBackend } from "../network"
import { SPRITE_KEYS } from "../constants"
import {
  loadCachedState,
  saveCachedSection,
  clearCachedState,
  queueTaskCreate,
  getPendingOperations,
  deletePendingOperation,
  incrementOperationAttempts,
  markOperationFailed,
  deleteFailedOperations,
  queueTaskComplete,
  queueTaskDelete,
  saveCachedStoreItems,
  saveCachedInventory,
} from "../offline/cache"

axios.interceptors.request.use(config => {
  const token = localStorage.getItem("token")
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

function makeOptimisticTask(payload) {
  return {
    id: `local:${payload.client_id}`,
    client_id: payload.client_id,
    title: payload.title,
    description: payload.description || "",
    task_type: payload.task_type || "daily",
    repeats: payload.repeats || false,
    due_date: payload.due_date || null,
    is_private: payload.is_private || false,
    is_shared: payload.is_shared || false,
    done: false,
    last_completed: null,
    _pending: true,
  }
}

let flushOutboxInFlight = null

/** Exactly one outbox flush runs at a time; concurrent callers share the result. */
async function flushOutbox(userKey) {
  if (!userKey) return true
  if (flushOutboxInFlight) return flushOutboxInFlight

  flushOutboxInFlight = _flushOutbox(userKey)
  try {
    return await flushOutboxInFlight
  } finally {
    flushOutboxInFlight = null
  }
}

async function _flushOutbox(userKey) {
  const operations = await getPendingOperations(userKey)

  if (!operations.length) {
    await deleteFailedOperations()
    return true
  }

  let allDone = true

  for (const operation of operations) {
    try {
      if (operation.type === "create_task") {
        await axios.post(`${API}/tasks`, operation.payload)
      } else if (operation.type === "complete_task") {
        await axios.patch(`${API}/tasks/${operation.taskId}/complete`)
      } else if (operation.type === "delete_task") {
        await axios.delete(`${API}/tasks/${operation.taskId}`)
      }

      if (operation.type === "delete_task") {
        const cachedState = await loadCachedState(userKey)
        const updatedTasks = (cachedState?.tasks || []).filter(task => task.id !== operation.taskId)
        await saveCachedSection(userKey, "tasks", updatedTasks)
      }

      await deletePendingOperation(operation.id)
    } catch (error) {
      console.error("Could not sync queued task", error)
      await incrementOperationAttempts(operation.id, 1)

      const maxRetries = 5
      if ((operation.attempts || 0) >= maxRetries) {
        await markOperationFailed(operation.id)
      }
      allDone = false
    }
  }

  return allDone
}

export default function useTaskManager() {
  const [user, setUser] = useState(() => {
    const u = localStorage.getItem("user")
    return u ? JSON.parse(u) : null
  })
  const [tasks, setTasks] = useState([])
  const [coins, setCoins] = useState(0)
  const [buddyTasks, setBuddyTasks] = useState([])
  const [buddySharedTasks, setBuddySharedTasks] = useState([])
  const [equippedSprites, setEquippedSprites] = useState({})
  const [lastSyncedTime, setLastSyncedTime] = useState(null)
  const userKey = user?.email || user?.username || null

  function handleLogin(data) {
    localStorage.setItem("token", data.access_token)
    localStorage.setItem("user", JSON.stringify({ username: data.username, email: data.email }))
    setUser({ username: data.username, email: data.email })
  }

  function handleLogout() {
    if (userKey) clearCachedState(userKey).catch(console.error)

    localStorage.removeItem("token")
    localStorage.removeItem("user")

    setUser(null)
    setTasks([])
    setBuddyTasks([])
    setBuddySharedTasks([])
    setCoins(0)
    setEquippedSprites({})
  }

  function applyAppState(appState) {
    if (!appState) return

    const { coins: cachedCoins, equipped, storeItems } = appState
    setCoins(cachedCoins ?? 0)

    const sprites = {}
    SPRITE_KEYS.forEach(key => {
      if (equipped?.[key]) sprites[key] = equipped[key]
    })
    setEquippedSprites(sprites)

    const equippedItems = {}
    Object.entries(equipped || {}).forEach(([type, value]) => {
      if (SPRITE_KEYS.has(type)) {
        equippedItems[type] = value
      } else {
        const found = (storeItems || []).find(item => item.id === value)
        if (found) equippedItems[type] = found
      }
    })

    applyTheme(equippedItems)
  }

  async function hydrateFromCache() {
    if (!userKey) return false

    try {
      const cached = await loadCachedState(userKey)
      if (!cached) return false

      if (cached.tasks) setTasks(cached.tasks)
      if (cached.buddyTasks) setBuddyTasks(cached.buddyTasks)
      if (cached.buddySharedTasks) setBuddySharedTasks(cached.buddySharedTasks)
      if (cached.appState) applyAppState(cached.appState)
      if (cached._lastSynced) setLastSyncedTime(cached._lastSynced)

      return true
    } catch (error) {
      console.error("Could not load offline cache", error)
      return false
    }
  }

  async function fetchTasks() {
    try {
      const res = await axios.get(`${API}/tasks`)
      const operations = await getPendingOperations(userKey)
      const pendingCreates = operations.filter(op => op.type === "create_task")
      const serverClientIds = new Set(res.data.map(task => task.client_id).filter(Boolean))

      const optimisticTasks = pendingCreates
        .filter(op => !serverClientIds.has(op.payload.client_id))
        .map(op => makeOptimisticTask(op.payload))

      const mergedTasks = [...res.data, ...optimisticTasks]
      setTasks(mergedTasks)
      await saveCachedSection(userKey, "tasks", mergedTasks)
      return true
    } catch (error) {
      console.error("Could not refresh tasks", error)
      return false
    }
  }

  async function fetchBuddyTasks() {
    try {
      const res = await axios.get(`${API}/buddy/tasks`)
      setBuddyTasks(res.data)
      await saveCachedSection(userKey, "buddyTasks", res.data)
      return true
    } catch (error) {
      if (error.response) {
        setBuddyTasks([])
        await saveCachedSection(userKey, "buddyTasks", [])
        return true
      }
      // No response means network/backend unavailable; preserve the cached buddy tasks.
      return false
    }
  }

  async function fetchBuddySharedTasks() {
    try {
      const res = await axios.get(`${API}/buddy/shared`)
      setBuddySharedTasks(res.data)
      await saveCachedSection(userKey, "buddySharedTasks", res.data)
      return true
    } catch (error) {
      if (error.response) {
        setBuddySharedTasks([])
        await saveCachedSection(userKey, "buddySharedTasks", [])
        return true
      }
      return false
    }
  }

  async function fetchAppState() {
    try {
      const [stateRes, itemsRes] = await Promise.all([
        axios.get(`${API}/state`),
        axios.get(`${API}/store/items`),
      ])

      const appState = {
        coins: stateRes.data.coins,
        equipped: stateRes.data.equipped || {},
        storeItems: itemsRes.data,
      }

      applyAppState(appState)
      await saveCachedSection(userKey, "appState", appState)
      await saveCachedStoreItems(userKey, itemsRes.data)
      return true
    } catch (error) {
      console.error("Could not refresh app state", error)
      return false
    }
  }

  async function fetchInventory() {
    try {
      const invRes = await axios.get(`${API}/store/inventory`)
      await saveCachedInventory(userKey, invRes.data)
      return true
    } catch (error) {
      console.error("Could not refresh inventory", error)
      return false
    }
  }

  async function refreshFromServer() {
    if (!userKey) return false

    warmBackend() // wake-up optimization only

    const outboxSynced = await flushOutbox(userKey)
    const results = await Promise.all([
      fetchTasks(),
      fetchBuddyTasks(),
      fetchBuddySharedTasks(),
      fetchAppState(),
      fetchInventory(),
    ])

    return outboxSynced && results.every(Boolean)
  }

  async function retryFailedOperations() {
    await deleteFailedOperations()
    const synced = await flushOutbox(userKey)
    if (synced) await refreshFromServer()
  }

  // Initial load: hydrate from cache first (and wait for it) so a slow
  // IndexedDB read can never resolve after, and overwrite, fresh server data.
  useEffect(() => {
    if (!userKey) return

    loadFonts()
    ;(async () => {
      await hydrateFromCache()
      await refreshFromServer()
    })()

    function handleOnline() {
      retryFailedOperations()
    }
    function handleVisibility() {
      if (document.visibilityState === "visible") refreshFromServer()
    }

    window.addEventListener("online", handleOnline)
    document.addEventListener("visibilitychange", handleVisibility)
    return () => {
      window.removeEventListener("online", handleOnline)
      document.removeEventListener("visibilitychange", handleVisibility)
    }
  }, [userKey])

  // Live updates: reconnecting WebSocket that triggers a refresh on any change.
  useEffect(() => {
    if (!userKey) return

    let ws = null
    let retryTimer = null
    let stopped = false

    async function connect() {
      if (stopped || !navigator.onLine) return
      warmBackend() // best-effort wake-up only
      if (stopped) return

      const token = localStorage.getItem("token")
      const wsBase = API.replace(/^http/, "ws")
      ws = new WebSocket(`${wsBase}/ws?token=${token}`)

      ws.onmessage = event => {
        try {
          const msg = JSON.parse(event.data)
          if (msg.type === "tasks_changed") refreshFromServer()
        } catch {
          // Ignore malformed messages.
        }
      }
      ws.onerror = error => console.error("WebSocket error", error)
      ws.onclose = () => {
        if (!stopped) retryTimer = setTimeout(connect, 5000)
      }
    }

    function handleOnline() {
      if (!ws || ws.readyState === WebSocket.CLOSED) connect()
    }

    connect()
    window.addEventListener("online", handleOnline)
    return () => {
      stopped = true
      clearTimeout(retryTimer)
      window.removeEventListener("online", handleOnline)
      if (ws) ws.close()
    }
  }, [userKey])

  async function addTask(data) {
    const clientId = crypto.randomUUID()
    const payload = { ...data, client_id: clientId }
    const optimisticTask = makeOptimisticTask(payload)
    const nextTasks = [...tasks, optimisticTask]

    const operation = {
      id: `create_task:${clientId}`,
      type: "create_task",
      payload,
      createdAt: new Date().toISOString(),
    }

    // One IndexedDB transaction persists both the local task and its outbox entry.
    await queueTaskCreate(userKey, nextTasks, operation)
    setTasks(nextTasks)

    if (!navigator.onLine) return

    const synced = await flushOutbox(userKey)
    if (synced) await fetchTasks()
  }

  async function toggleDone(task) {
    const updatedTasks = tasks.map(t => (t.id === task.id ? { ...t, done: !t.done } : t))

    if (task._pending) {
      // Offline-safe order: persist to IndexedDB first, then update the screen,
      // so a force-close right after this still leaves nothing lost.
      const operation = {
        id: `complete_task:${task.id}`,
        type: "complete_task",
        taskId: task.id,
        createdAt: new Date().toISOString(),
      }
      await queueTaskComplete(userKey, updatedTasks, operation)
      setTasks(updatedTasks)
      return
    }

    setTasks(updatedTasks)
    try {
      const res = await axios.patch(`${API}/tasks/${task.id}/complete`)
      if (!task.done) setCoins(res.data.total_coins)
      fetchTasks()
      fetchBuddyTasks()
      fetchBuddySharedTasks()
    } catch (error) {
      if (!navigator.onLine) {
        const operation = {
          id: `complete_task:${task.id}`,
          type: "complete_task",
          taskId: task.id,
          createdAt: new Date().toISOString(),
        }
        await queueTaskComplete(userKey, updatedTasks, operation)
        setTasks(updatedTasks)
      } else {
        throw error
      }
    }
  }

  async function deleteTask(id) {
    if (id === undefined || id === null) {
      console.error("Invalid task ID passed to deleteTask:", id)
      return
    }

    const taskId = String(id)
    const updatedTasks = tasks.filter(task => String(task.id) !== taskId)

    if (taskId.startsWith("local:")) {
      // Offline-safe order: persist to IndexedDB first, then update the screen.
      const operation = {
        id: `delete_task:${taskId}`,
        type: "delete_task",
        taskId,
        createdAt: new Date().toISOString(),
      }
      await queueTaskDelete(userKey, updatedTasks, operation)
      setTasks(updatedTasks)
      return
    }

    setTasks(updatedTasks)
    try {
      await axios.delete(`${API}/tasks/${taskId}`)
      fetchTasks()
      fetchBuddyTasks()
      fetchBuddySharedTasks()
    } catch (error) {
      if (!navigator.onLine) {
        const operation = {
          id: `delete_task:${taskId}`,
          type: "delete_task",
          taskId,
          createdAt: new Date().toISOString(),
        }
        await queueTaskDelete(userKey, updatedTasks, operation)
        setTasks(updatedTasks)
      } else {
        throw error
      }
    }
  }

  return {
    user, handleLogin, handleLogout,
    tasks, buddyTasks, buddySharedTasks,
    coins, setCoins,
    equippedSprites, lastSyncedTime,
    addTask, toggleDone, deleteTask,
  }
}
