"use client"

import { useEffect, useState } from "react"

// The time, updated once a second.
export function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return now
}

// The blinking accent square. It blinks on the clock's tick: an endless CSS animation
// would keep the browser making frames all the time, even between blinks.
export default function Mark({ now, alert = false }: { now: Date; alert?: boolean }) {
  return <span className="mark" data-off={now.getSeconds() % 2 || undefined} data-alert={alert || undefined} />
}
