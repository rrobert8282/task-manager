import { afterEach, expect, it, vi } from "vitest"
import { GET } from "@/app/api/updates/route"

afterEach(() => vi.unstubAllGlobals())

const manifest = { version: "1.2.0", minNative: 3, sha256: "abc" }
const github = (reply: () => Promise<Response>) => vi.stubGlobal("fetch", vi.fn(reply))
const ask = (query: string) =>
  GET(new Request(`http://x/api/updates${query}`)).then(async r => ({ status: r.status, data: await r.json() }))
const none = { status: 200, data: { update: false } }

it("offers the latest bundle to an APK that can run it", async () => {
  github(async () => Response.json(manifest))
  const offer = {
    update: true, version: "1.2.0", checksum: "abc",
    url: "https://github.com/rrobert8282/task-manager/releases/download/web-v1.2.0/bundle.zip",
  }
  expect(await ask("?native=3")).toEqual({ status: 200, data: offer })
  expect(await ask("?native=4")).toEqual({ status: 200, data: offer })
})

it("offers nothing to an older APK, or one that doesn't say", async () => {
  github(async () => Response.json(manifest))
  for (const query of ["?native=2", "?native=x", ""]) expect(await ask(query)).toEqual(none)
})

it("offers nothing when GitHub is down or has no release", async () => {
  github(async () => { throw new TypeError("fetch failed") })
  expect(await ask("?native=3")).toEqual(none)
  github(async () => new Response("Not Found", { status: 404 }))
  expect(await ask("?native=3")).toEqual(none)
})
