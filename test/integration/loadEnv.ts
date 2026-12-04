import { existsSync } from 'node:fs'

// The integration tests read the same .env as the app.
if (existsSync('.env')) process.loadEnvFile('.env')

// Never the paid Claude API in tests: Chef runs on its rules here.
process.env.ANTHROPIC_API_KEY = ''
