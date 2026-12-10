export type TaskType = "daily" | "weekly" | "date"

export type Task = {
  id: string // the client_id
  owner: number
  title: string
  description: string
  task_type: TaskType
  repeats: boolean
  due_date: string | null
  is_private: boolean
  is_shared: boolean
  done: boolean
  last_completed: string | null
}

export type NewTask = Pick<Task, "id" | "title" | "description" | "task_type" | "repeats" | "due_date" | "is_private" | "is_shared">

export type Op =
  | { kind: "create"; task: NewTask }
  | { kind: "done"; id: string; done: boolean; date: string }
  | { kind: "edit"; id: string; description: string }
  | { kind: "delete"; id: string }

export type User = { id: number; username: string; email: string }

export type State = { coins: number; equipped: Record<string, string>; owned: string[] }

export type Snapshot = {
  user: User
  buddy: { id: number; username: string } | null
  tasks: Task[] // mine and the buddy's visible ones
  state: State
}

export type SyncResponse = Snapshot & { token: string }
