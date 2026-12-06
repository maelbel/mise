import type { ModuleOptions } from '@vite-pwa/nuxt'

/**
 * Mise as an installable app (PWA), for `pwa` in nuxt.config.ts.
 *
 * The service worker keeps only the app's own files: code, styles, fonts and
 * icons. Pages are rendered by the server with the session, and /api answers
 * per account, so neither is ever cached: no navigation fallback and no runtime
 * caching. Offline, the app shows the browser's usual network error.
 */
export const pwaOptions = {
  registerType: 'autoUpdate',
  manifest: {
    name: 'Mise',
    short_name: 'Mise',
    description: 'Planifier la semaine avant de cuisiner.',
    lang: 'fr',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    theme_color: '#f7f5f0',
    background_color: '#f7f5f0',
    // Made from public/icon.svg by `npm run icons:generate`.
    icons: [
      { src: '/pwa-64x64.png', sizes: '64x64', type: 'image/png' },
      { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
      { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
      { src: '/maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  generateSW: {
    globPatterns: ['**/*.{js,css,woff2,png,svg,ico}'],
    navigateFallback: null,
    runtimeCaching: [],
    cleanupOutdatedCaches: true,
  },
  client: { installPrompt: false },
  // No service worker in development: edits must always show up.
  devOptions: { enabled: false },
} satisfies Partial<ModuleOptions>
