// Everything the store sells. Palette colours are in client/look.ts, names in client/i18n;
// scenes are baked ASCII animations in public/scenes, tinted top to bottom, or live
// gtfo-engine vector scenes (client/vector.ts); "hybrid" draws one over the other.
export type Kind = "palette" | "scene"
export type Item = { key: string; kind: Kind; cost: number; colors?: [string, string]; style?: "vector" | "hybrid" }

export const KINDS: Kind[] = ["palette", "scene"]

export const CATALOG: Item[] = [
  { key: "gtfo", kind: "palette", cost: 0 },
  { key: "ice", kind: "palette", cost: 0 },
  { key: "mono", kind: "palette", cost: 0 },
  { key: "signal", kind: "palette", cost: 60 },
  { key: "violet", kind: "palette", cost: 100 },

  { key: "ocean", kind: "scene", cost: 0, colors: ["#3ef0e8", "#ff5ad2"] },
  { key: "reef", kind: "scene", cost: 120, colors: ["#5ef2ff", "#ffcf5a"] },
  { key: "tide", kind: "scene", cost: 80, colors: ["#f4f0ff", "#3fa9ff"] },
  { key: "rain", kind: "scene", cost: 60, colors: ["#8fb8ff", "#4de0ff"] },
  { key: "forest", kind: "scene", cost: 90, colors: ["#e6f5b0", "#3fd17a"] },
  { key: "snow", kind: "scene", cost: 90, colors: ["#ffffff", "#9fd0ff"] },
  { key: "dunes", kind: "scene", cost: 100, colors: ["#ffe9c2", "#ff9a4d"] },
  { key: "ember", kind: "scene", cost: 110, colors: ["#ffd27a", "#ff5a2a"] },
  { key: "aurora", kind: "scene", cost: 150, colors: ["#b48cff", "#4dffa6"] },
  { key: "space", kind: "scene", cost: 100, colors: ["#c8d4ff", "#ffb86b"] },
  { key: "cluster", kind: "scene", cost: 140, colors: ["#9ab8ff", "#ff7ad9"], style: "vector" },
  { key: "grid", kind: "scene", cost: 160, colors: ["#7af0ff", "#b06bff"], style: "hybrid" },
  { key: "field", kind: "scene", cost: 130, colors: ["#4dffd2", "#7a5cff"] },
  { key: "ship", kind: "scene", cost: 160, colors: ["#9fe8ff", "#ff8a3d"] },
  { key: "brain", kind: "scene", cost: 180, colors: ["#ffb34d", "#4de8ff"], style: "vector" },
  { key: "off", kind: "scene", cost: 0 },
]

export const item = (key: string) => CATALOG.find(i => i.key === key)

// What to show for each kind: the equipped item, or the first free one.
export function look(equipped: Record<string, string>) {
  const valid = (kind: Kind) => item(equipped[kind])?.kind === kind ? equipped[kind] : CATALOG.find(i => i.kind === kind)!.key
  return { palette: valid("palette"), scene: valid("scene") }
}
