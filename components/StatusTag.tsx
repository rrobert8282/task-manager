import type { Status } from "@/client/store"
import "./StatusTag.css"

// From next-component-library's StatusTag: the shape says the state before the
// color does, so it reads in black and white too.
const tags: Record<Status, [marker: string, tone: string]> = {
  synced: ["●", "ok"],
  syncing: ["◐", "busy"],
  offline: ["○", "off"],
}

export default function StatusTag({ status, children }: { status: Status; children: React.ReactNode }) {
  const [marker, tone] = tags[status]
  return (
    <span className="status-tag" data-tone={tone}>
      <span aria-hidden="true">{marker}</span>
      {children}
    </span>
  )
}
