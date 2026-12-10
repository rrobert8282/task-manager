// Everything the store sells. Palettes are CSS (app/globals.css, [data-theme]);
// scenes are baked ASCII animations in public/scenes, tinted top to bottom.
export type Kind = "palette" | "scene"
export type Item = { key: string; kind: Kind; name: string; cost: number; colors?: [string, string] }

export const KINDS: Kind[] = ["palette", "scene"]

export const CATALOG: Item[] = [
  { key: "gtfo", kind: "palette", name: "Amber", cost: 0 },
  { key: "ice", kind: "palette", name: "Ice", cost: 0 },
  { key: "mono", kind: "palette", name: "Mono", cost: 0 },
  { key: "signal", kind: "palette", name: "Signal", cost: 60 },
  { key: "violet", kind: "palette", name: "Violet", cost: 100 },

  { key: "ocean", kind: "scene", name: "Ocean", cost: 0, colors: ["#3ef0e8", "#ff5ad2"] },
  { key: "space", kind: "scene", name: "Space", cost: 100, colors: ["#c8d4ff", "#ffb86b"] },
  { key: "aurora", kind: "scene", name: "Aurora", cost: 150, colors: ["#b48cff", "#4dffa6"] },
  { key: "off", kind: "scene", name: "Off", cost: 0 },
]

export const item = (key: string) => CATALOG.find(i => i.key === key)

// What to show for each kind: the equipped item, or the first free one.
export function look(equipped: Record<string, string>) {
  const valid = (kind: Kind) => item(equipped[kind])?.kind === kind ? equipped[kind] : CATALOG.find(i => i.kind === kind)!.key
  return { palette: valid("palette"), scene: valid("scene") }
}
