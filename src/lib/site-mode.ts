/**
 * GitHub Pages support.
 *
 * `next.config.ts` turns these two NEXT_PUBLIC_* vars into build-time constants only when
 * STATIC_EXPORT=true is set (the `build:pages` script does this). In the normal full-stack
 * build they are empty/false and every line below is a no-op, so Payload + Razorpay behave
 * exactly as before.
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
export const STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === 'true'

/** Strip the GitHub Pages basePath from a raw `window.location.pathname` read. */
export function stripBasePath(pathname: string): string {
  if (!BASE_PATH) return pathname
  if (pathname === BASE_PATH) return '/'
  if (pathname.startsWith(BASE_PATH + '/')) return pathname.slice(BASE_PATH.length) || '/'
  return pathname
}

/** Add the GitHub Pages basePath back on before calling history.pushState/replaceState. */
export function withBasePath(pathname: string): string {
  if (!BASE_PATH) return pathname
  return pathname === '/' ? BASE_PATH + '/' : BASE_PATH + pathname
}
