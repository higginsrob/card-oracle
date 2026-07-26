/**
 * Resolve a path under Vite `public/` with the correct GitHub Pages base
 * (e.g. `/card-oracle/` on project sites, `/` locally / user sites).
 */
export function publicUrl(path: string): string {
  const base = import.meta.env.BASE_URL || '/'
  const clean = path.replace(/^\//, '')
  return base.endsWith('/') ? `${base}${clean}` : `${base}/${clean}`
}

/** Absolute http(s) URL for a public asset on the current origin + base. */
export function publicAbsoluteUrl(path: string): string {
  return new URL(publicUrl(path), window.location.href).toString()
}
