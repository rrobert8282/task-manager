import { useT } from "@/client/settings"
import type { FeedLine } from "@/client/store"
import "./Feed.css"

// Bottom right: what happened this session, newest last (gtfo-ui system feed).
export default function Feed({ lines }: { lines: FeedLine[] }) {
  const t = useT().feed
  return (
    <section className="feed boot" style={{ "--i": 9 } as React.CSSProperties} aria-live="polite">
      <h2 className="head"><span>{t.title}</span><span className="dim">{t.live}</span></h2>
      <ol>
        {lines.length === 0 && <li><span className="t num">--:--:--</span><span className="m">{t.idle}</span></li>}
        {lines.map(l => (
          <li key={l.id} data-tone={l.tone}><span className="t num">{l.time}</span><span className="m">{l.say(t)}</span></li>
        ))}
      </ol>
    </section>
  )
}
