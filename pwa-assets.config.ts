import { defineConfig } from '@vite-pwa/assets-generator/config'

/**
 * The PNG icons and favicon.ico, made from public/icon.svg by
 * `npm run icons:generate` and committed. The source already has its limestone
 * background and its margins, so nothing is added around it.
 */
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    transparent: { sizes: [64, 192, 512], favicons: [[48, 'favicon.ico']], padding: 0 },
    maskable: { sizes: [512], padding: 0 },
    apple: { sizes: [180], padding: 0 },
  },
  images: ['public/icon.svg'],
})
