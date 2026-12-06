import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { pwaOptions } from '../../pwa.options'

const publicDir = fileURLToPath(new URL('../../public/', import.meta.url))

describe('installable app (PWA)', () => {
  it('lists icons that are in public/, including a maskable 512 px one', () => {
    const icons = pwaOptions.manifest ? pwaOptions.manifest.icons ?? [] : []
    expect(icons.length).toBeGreaterThan(0)
    for (const icon of icons) expect(existsSync(publicDir + icon.src.replace(/^\//, '')), icon.src).toBe(true)
    expect(icons).toContainEqual(expect.objectContaining({ sizes: '512x512', purpose: 'maskable' }))
    expect(icons).toContainEqual(expect.objectContaining({ sizes: '192x192' }))
  })

  it('opens standalone, in French, on the week page', () => {
    expect(pwaOptions.manifest).toMatchObject({ name: 'Mise', lang: 'fr', display: 'standalone', start_url: '/' })
  })

  it('never serves pages or /api from the cache', () => {
    const sw = pwaOptions.generateSW ?? {}
    // Pages are rendered with the session: no cached page stands in for them.
    expect(sw.navigateFallback).toBeNull()
    expect(sw.runtimeCaching ?? []).toEqual([])
    expect((sw.globPatterns ?? []).join(' ')).not.toMatch(/html|json/)
  })

  it('has the logo and the head icons in public/', () => {
    for (const file of ['logo.svg', 'icon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png']) {
      expect(existsSync(publicDir + file), file).toBe(true)
    }
  })
})
