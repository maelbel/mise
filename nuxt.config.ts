import { pwaOptions } from './pwa.options'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  // Nuxt UI also registers @nuxt/fonts, @nuxt/icon and @nuxtjs/color-mode.
  modules: ['@nuxt/ui', '@pinia/nuxt', '@nuxt/test-utils/module', 'nuxt-auth-utils', '@vite-pwa/nuxt'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  css: ['~/assets/css/main.css'],
  components: [{ path: '~/components', pathPrefix: false }],
  fonts: {
    // The "Mael Belliard" design system: Jost for text, Josefin Sans for the
    // wordmark and eyebrows, JetBrains Mono for numbers.
    families: [
      { name: 'Jost', provider: 'google', weights: [400, 500], styles: ['normal', 'italic'] },
      { name: 'Josefin Sans', provider: 'google', weights: [300, 400] },
      { name: 'JetBrains Mono', provider: 'google', weights: [400] },
    ],
  },
  // Light or dark: the device's setting by default, or the choice in Profil › Compte.
  colorMode: { preference: 'system', fallback: 'light' },
  ui: {
    theme: {
      // Ink buttons and fields by default, as in the design system.
      defaultVariants: { color: 'neutral' },
    },
  },
  icon: {
    // The design system's own line icons (app/assets/icons), as `i-mise-<name>`.
    customCollections: [{ prefix: 'mise', dir: './app/assets/icons' }],
    // Served with the app: no request to the Iconify API.
    serverBundle: 'local',
    // Inline SVG: thin lines stay as sharp as before (CSS masks render them lighter).
    mode: 'svg',
  },
  app: {
    head: {
      title: 'Mise',
      htmlAttrs: { lang: 'fr' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        // The browser and phone bars take the page's colour: limestone, or ink in dark mode.
        { name: 'theme-color', content: '#f7f5f0', media: '(prefers-color-scheme: light)' },
        { name: 'theme-color', content: '#0e0f11', media: '(prefers-color-scheme: dark)' },
      ],
      // Icons made from public/icon.svg (`npm run icons:generate`); the logo is the SVG favicon.
      link: [
        { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
        { rel: 'icon', href: '/logo.svg', type: 'image/svg+xml' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon-180x180.png' },
      ],
    },
  },
  // Installable on a phone or a computer (PWA). The service worker keeps only the
  // app's own files (code, styles, fonts, icons) so it opens fast; pages and /api
  // always come from the server, so data and sessions are never served from a cache.
  // Vitest can't load the plugin that registers the service worker, and tests don't need it.
  pwa: process.env.VITEST ? { ...pwaOptions, client: { ...pwaOptions.client, registerPlugin: false } } : pwaOptions,
  runtimeConfig: {
    session: {
      // Logged in for 30 days on a device, unless the password changes or the account is disabled.
      maxAge: 60 * 60 * 24 * 30,
      // Secure cookies need HTTPS (localhost is fine). For plain HTTP on a home
      // network, set NUXT_SESSION_COOKIE_SECURE=false.
      cookie: { sameSite: 'lax', secure: true },
    },
  },
  typescript: { strict: true },
})
