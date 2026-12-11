import type { Metadata, Viewport } from "next"
import { restoreLook } from "@/client/look"
import "./globals.css"

export const metadata: Metadata = { title: "Task Manager", icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/favicon.png", sizes: "48x48" }], apple: "/apple-icon.png" } }
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      {/* the saved colours and language, back on <html> before the first paint */}
      <head><script dangerouslySetInnerHTML={{ __html: restoreLook }} /></head>
      <body>{children}</body>
    </html>
  )
}
