// Everything the store sells. The look of each item lives in app/globals.css,
// selected by [data-<kind>="<key>"] on <html>.
export type Kind = "palette" | "border" | "font" | "effect"
export type Item = { key: string; kind: Kind; name: string; cost: number }

export const KINDS: Kind[] = ["palette", "border", "font", "effect"]

export const CATALOG: Item[] = [
  { key: "phosphor", kind: "palette", name: "Phosphor", cost: 0 },
  { key: "amber", kind: "palette", name: "Amber", cost: 0 },
  { key: "paper", kind: "palette", name: "Paper", cost: 0 },
  { key: "gtfo", kind: "palette", name: "GTFO", cost: 50 },
  { key: "ice", kind: "palette", name: "Ice", cost: 75 },
  { key: "midnight", kind: "palette", name: "Midnight", cost: 100 },
  { key: "synth", kind: "palette", name: "Synth", cost: 120 },

  { key: "single", kind: "border", name: "Single", cost: 0 },
  { key: "dashed", kind: "border", name: "Dashed", cost: 40 },
  { key: "double", kind: "border", name: "Double", cost: 60 },
  { key: "heavy", kind: "border", name: "Heavy", cost: 60 },

  { key: "system", kind: "font", name: "System mono", cost: 0 },
  { key: "jetbrains", kind: "font", name: "JetBrains Mono", cost: 50 },
  { key: "plex", kind: "font", name: "IBM Plex Mono", cost: 50 },
  { key: "vt323", kind: "font", name: "VT323", cost: 80 },

  { key: "none", kind: "effect", name: "None", cost: 0 },
  { key: "glow", kind: "effect", name: "Glow", cost: 75 },
  { key: "scanlines", kind: "effect", name: "Scanlines", cost: 75 },
  { key: "crt", kind: "effect", name: "CRT", cost: 150 },
]

export const item = (key: string) => CATALOG.find(i => i.key === key)

// What to show for each kind: the equipped item, or the first free one.
export function look(equipped: Record<string, string>) {
  return Object.fromEntries(KINDS.map(kind => [kind, equipped[kind] ?? CATALOG.find(i => i.kind === kind)!.key]))
}
