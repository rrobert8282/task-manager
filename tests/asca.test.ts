import { readFileSync } from "node:fs"
import { expect, it } from "vitest"
import { openAsca } from "@/client/asca"
import { CATALOG } from "@/shared/catalog"

const open = (name: string) => {
  const b = readFileSync(`public/scenes/${name}.asca`)
  return openAsca(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))
}

it("decodes every scene in the catalog and loops back to the same first frame", () => {
  for (const { key: name } of CATALOG.filter(i => i.colors && i.style !== "vector")) {
    const a = open(name)
    expect([a.cols, a.rows, a.fps]).toEqual([100, 42, 12])
    a.next()
    const first = a.grid.slice()
    expect(first.some(g => g > 0)).toBe(true)
    for (let i = 0; i < a.frames; i++) a.next() // one full loop
    expect(a.grid).toEqual(first)
  }
})

it("rejects files that are not .asca v1", () => {
  expect(() => openAsca(new ArrayBuffer(48))).toThrow()
})
