import type { FeedLine } from "@/client/store"
import "./Feed.css"

// Bottom right: what happened this session, newest last (gtfo-ui system feed).
export default function Feed({ lines }: { lines: FeedLine[] }) {
  return (
    <section className="feed boot" style={{ "--i": 9 } as React.CSSProperties} aria-live="polite">
      <h2 className="head"><span>feed</span><span className="dim">live</span></h2>
      <ol>
        {lines.length === 0 && <li><span className="t num">--:--:--</span><span className="m">standing by</span></li>}
        {lines.map(l => (
          <li key={l.id} data-tone={l.tone}><span className="t num">{l.time}</span><span className="m">{l.text}</span></li>
        ))}
      </ol>
    </section>
  )
}
