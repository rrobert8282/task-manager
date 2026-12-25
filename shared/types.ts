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

export type User = { id: number; username: string; email: string; has_password: boolean }

export type State = { coins: number; equipped: Record<string, string>; owned: string[] }

export type Snapshot = {
  user: User
  buddy: { id: number; username: string } | null
  tasks: Task[] // mine and the buddy's visible ones
  state: State
}

export type SyncResponse = Snapshot & { token: string }

// GET /api/updates: the web bundle the Android app should run.
export type Update = { update: false } | { update: true; version: string; url: string; checksum: string }

// What the API puts in { error }. The client shows each in the user's language (client/i18n).
export type ErrorCode =
  | "server" | "bad_request" | "signed_out" | "session_expired" | "no_account"
  | "register_fields" | "email_taken" | "bad_login"
  | "password_length" | "password_personal" | "password_leaked" | "reset_invalid" | "bad_confirm"
  | "google_off" | "google_invalid" | "google_no_email"
  | "has_buddy" | "bad_code" | "empty_note" | "not_buddy_task"
  | "no_item" | "no_coins" | "not_owned"
  | "demo_only" | "demo_full"
