import type { Metadata, Viewport } from "next"
import "./globals.css"

export const metadata: Metadata = { title: "Task Manager", icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/favicon.png", sizes: "48x48" }], apple: "/apple-icon.png" } }
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" }

// Puts the saved theme on <html> before the first paint.
const theme = `try{const e=JSON.parse(localStorage.getItem("task-manager")).snapshot.state.equipped;for(const k in e)document.documentElement.dataset[k==="palette"?"theme":k]=e[k]}catch{}`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: theme }} /></head>
      <body>{children}</body>
    </html>
  )
}
