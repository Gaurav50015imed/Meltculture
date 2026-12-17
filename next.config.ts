import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const makePublicPreviewURL = (() => {
  const publicURL = process.env.FIGMA_PUBLIC_URL
  if (!publicURL) return undefined

  try {
    return new URL(publicURL)
  } catch {
    return undefined
  }
})()

// GitHub Pages static build (`pnpm build:pages`, see scripts/build-static.mjs). GitHub Pages can
// only serve static files, so it cannot run Payload or the Razorpay API routes - those routes are
// moved out of src/app for this build only (and restored immediately after) and the storefront
// falls back to a WhatsApp enquiry instead (see src/lib/site-mode.ts). The normal `pnpm build`
// (STATIC_EXPORT unset) is untouched: full Payload + Razorpay, `output: 'standalone'`.
const STATIC_EXPORT = process.env.STATIC_EXPORT === 'true' && process.env.NODE_ENV === 'production'
// Repo name for https://<user>.github.io/<repo>/ - override with GHPAGES_BASE_PATH if the repo is renamed.
const BASE_PATH = STATIC_EXPORT ? (process.env.GHPAGES_BASE_PATH ?? '/Meltculture') : ''

const nextConfig: NextConfig = {
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
  ...(STATIC_EXPORT
    ? {
        // `output: 'export'` cannot be combined with redirects()/rewrites() or a custom image
        // loader server, so those are only set for the normal full-stack build below.
        output: 'export' as const,
        basePath: BASE_PATH,
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {
        // Vercel manages its own serverless output. Keep standalone output for self-hosted Node deployments.
        ...(process.env.VERCEL ? {} : { output: 'standalone' as const }),
        // Friendly aliases for the app's own route names (/shop, /flora-fauna, /spooky-goth)
        async redirects() {
          return [
            { source: '/shop-all', destination: '/shop', permanent: true },
            { source: '/flora-and-fauna', destination: '/flora-fauna', permanent: true },
            { source: '/spooky-and-goth', destination: '/spooky-goth', permanent: true },
          ]
        },
        images: {
          loader: 'custom',
          loaderFile: './figma-image-loader.ts',
        },
      }),
  // Don't block publishing or preview deploys on errors if the emitted JS is valid
  typescript: {
    ignoreBuildErrors: true,
  },
  // `next dev` serves the Make preview at a per-sandbox cross-origin host. Next
  // blocks its dev resources (`/_next/*`, HMR WebSocket, internal endpoints)
  // unless the origin is listed here, and a blocked HMR socket stalls Turbopack
  // so the Payload `/admin` panel renders blank in the preview iframe.
  // Dev-only - ignored by `next build`.
  //
  // Next.js compares the Origin hostname without its port for dev resources.
  allowedDevOrigins: makePublicPreviewURL ? [makePublicPreviewURL.hostname] : [],
  // Prerender source maps add ~100 MB per static build worker
  enablePrerenderSourceMaps: false,
  experimental: {
    // Caps static build workers (~250-380 MB each) to lower `next build` peak memory
    cpus: 2,
    // Payload Admin uses Next Server Actions. In the Make preview proxy, the
    // browser origin is the public sandbox host while `x-forwarded-host` points
    // at the local dev server. Allow only that exact platform-provisioned host.
    serverActions: {
      allowedOrigins: makePublicPreviewURL ? [makePublicPreviewURL.host] : [],
    },
  },
  env: {
    NEXT_PUBLIC_SITE_URL: process.env.FIGMA_PUBLIC_URL || 'http://localhost:3000',
    // NOTE: Do not add FIGMA_OAUTH_CLIENT_SECRET, FIGMA_CONTENT_API_ACCESS_KEY,
    // or any other credential here. Values placed in `env` are inlined into
    // the JavaScript bundle by Next.js at build time and become readable by
    // anyone who can load the app's client assets. Server-side code
    // (payload.config.ts, route handlers, server components) can still read
    // these values from `process.env.*` without declaring them here. Only
    // public, non-secret values that explicitly need to be available in
    // browser code should be added - and those should use the `NEXT_PUBLIC_*`
    // naming convention.
    FIGMA_CONTENT_API_CONTENT_SYSTEM_ID: process.env.FIGMA_CONTENT_API_CONTENT_SYSTEM_ID,
    FIGMA_CONTENT_API_URL: process.env.FIGMA_CONTENT_API_URL,
    FIGMA_OAUTH_CLIENT_ID: process.env.FIGMA_OAUTH_CLIENT_ID,
    // Read by src/lib/site-mode.ts. Both are empty/false for the normal build, so the storefront
    // behaves exactly as before unless STATIC_EXPORT=true (the GitHub Pages build) set them.
    NEXT_PUBLIC_BASE_PATH: BASE_PATH,
    NEXT_PUBLIC_STATIC_EXPORT: String(STATIC_EXPORT),
    NEXT_PUBLIC_PRICES_CONFIRMED: String(process.env.PRICES_CONFIRMED === 'true'),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
