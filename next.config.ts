import type { NextConfig } from "next"

// The Android app is a static export of the same pages. It leaves out the
// API routes (route.ts) by only treating .tsx files as app files.
const mobile = process.env.BUILD_TARGET === "mobile"

const config: NextConfig = {
  output: mobile ? "export" : undefined,
  pageExtensions: mobile ? ["tsx"] : ["tsx", "ts"],
  images: { unoptimized: true },
  serverExternalPackages: ["@electric-sql/pglite"], // dev-only local database
  // The app calls the API from another origin on Android.
  headers: mobile ? undefined : async () => {
    return [{
      source: "/api/:path*",
      headers: [
        { key: "Access-Control-Allow-Origin", value: "*" },
        { key: "Access-Control-Allow-Methods", value: "GET, POST, DELETE, OPTIONS" },
        { key: "Access-Control-Allow-Headers", value: "Authorization, Content-Type" },
      ],
    }]
  },
}

export default config
