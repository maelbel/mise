import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/** The dark theme's variables, read from the stylesheet itself. */
function darkTheme(): Record<string, string> {
  const css = readFileSync(new URL('../../app/assets/css/main.css', import.meta.url), 'utf8')
  const block = css.match(/\.dark \{([^}]*)\}/)?.[1]
  if (!block) throw new Error('No .dark block in main.css')
  return Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6})/gi)].map(([, name, hex]) => [name!, hex!.toLowerCase()]))
}

/** WCAG 2 contrast ratio between two #rrggbb colours. */
function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    }) as [number, number, number]
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

describe('dark theme', () => {
  const t = darkTheme()

  it('uses the design system’s dark values', () => {
    expect(t).toMatchObject({
      '--ui-bg': '#0e0f11', '--ui-bg-muted': '#16181b', '--ui-text': '#e9e4da', '--ui-text-muted': '#a8a398',
      '--ui-border': '#2a2d33', '--ui-border-accented': '#6b6f77', '--ui-primary': '#c9a66b',
      '--ui-bg-inverted': '#e9e4da', '--ui-text-inverted': '#0e0f11', '--panel': '#16181b',
    })
  })

  // Text at 4.5:1 or more, control borders at 3:1, on the page and on surfaces.
  for (const background of ['--ui-bg', '--ui-bg-muted']) {
    it.each([
      ['--ui-text', 4.5],
      ['--ui-text-muted', 4.5],
      ['--ui-text-dimmed', 4.5],
      ['--ui-primary', 4.5],
      ['--ui-error', 4.5],
      ['--ui-border-accented', 3],
    ])(`keeps %s readable on ${background}`, (foreground, min) => {
      expect(contrast(t[foreground]!, t[background]!)).toBeGreaterThanOrEqual(min)
    })
  }

  it('keeps the main buttons readable', () => {
    expect(contrast(t['--ui-text-inverted']!, t['--ui-bg-inverted']!)).toBeGreaterThanOrEqual(15)
  })

  it('keeps the ink panels’ fixed colours readable on the dark panel', () => {
    // limestone-200, limestone-500, brass-300 and limestone-50, as the panels use them.
    for (const text of ['#e9e4da', '#8a857c', '#c9a66b', '#f7f5f0']) {
      expect(contrast(text, t['--panel']!)).toBeGreaterThanOrEqual(4.5)
    }
  })
})
