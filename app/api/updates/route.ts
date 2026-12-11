import { route } from "@/server/http"
import type { Update } from "@/shared/types"

const RELEASES = "https://github.com/rrobert8282/task-manager/releases"

// Written by .github/workflows/release-web.yml
type Manifest = { version: string; minNative: number; sha256: string }

async function latest(): Promise<Manifest | null> {
  try {
    const res = await fetch(`${RELEASES}/latest/download/manifest.json`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(5000),
    })
    return res.ok ? await res.json() : null
  } catch {
    return null // GitHub is down: the app asks again later
  }
}

// ?native= is the installed APK's versionCode.
export const GET = route(async (req): Promise<Update> => {
  const native = Number(new URL(req.url).searchParams.get("native"))
  const web = await latest()
  if (!web || !(native >= web.minNative)) return { update: false }
  return {
    update: true,
    version: web.version,
    url: `${RELEASES}/download/web-v${web.version}/bundle.zip`,
    checksum: web.sha256,
  }
})
