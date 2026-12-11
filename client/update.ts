import { App } from "@capacitor/app"
import { CapacitorUpdater } from "@capgo/capacitor-updater"
import type { Update } from "@/shared/types"
import { api } from "./api"

// Android only: downloads the latest web bundle and swaps to it on the next launch.

const EVERY = 10 * 60_000
let last = 0

export async function checkForUpdate() {
  if (Date.now() - last < EVERY) return
  const launch = !last
  last = Date.now()
  try {
    if (launch) {
      await CapacitorUpdater.notifyAppReady() // or the plugin rolls this bundle back
      const pending = await CapacitorUpdater.getNextBundle()
      if (pending?.status === "pending") return await CapacitorUpdater.reload()
    }
    await download()
  } catch {} // tries again later
}

async function download() {
  const { build } = await App.getInfo()
  const found = await api<Update>(`/updates?native=${build}`)
  if (!found.update) return
  const { version, url, checksum } = found
  if ((await CapacitorUpdater.current()).bundle.version === version) return

  const { bundles } = await CapacitorUpdater.list()
  const have = bundles.find(b => b.version === version)
  if (have?.status === "error") return // it failed to start on this phone and was rolled back
  const { id } = have ?? await CapacitorUpdater.download({ version, url, checksum })

  // On its own, next() also swaps when the app goes to the background, losing a half-typed task.
  await CapacitorUpdater.setMultiDelay({ delayConditions: [{ kind: "kill" }] })
  await CapacitorUpdater.next({ id })
}
