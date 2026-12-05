import { build } from 'esbuild'

// Bundles the database scripts into standalone files for the `migrate` image:
// they run on plain Node, without node_modules or tsx.
await build({
  entryPoints: ['scripts/createDb.ts', 'scripts/migrate.ts', 'scripts/createUser.ts'],
  outdir: 'dist/tools',
  outExtension: { '.js': '.mjs' },
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node24',
  // Some bundled packages are CommonJS and call require().
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
  logLevel: 'info',
})
