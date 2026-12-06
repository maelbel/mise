<div align="center">

<img src="public/logo.svg" alt="" width="96">

# — MISE

**Plan the week before you cook.**

A self-hosted meal planner for a household: weekly menus, recipes with their cost,
a pantry that knows what you already have, a shopping list in store order, and
daily nutrition targets that a built-in assistant helps you reach.

![Nuxt 4](https://img.shields.io/badge/Nuxt-4.6-00DC82?logo=nuxt&logoColor=white)
![Vue 3](https://img.shields.io/badge/Vue-3.5-4FC08D?logo=vuedotjs&logoColor=white)
![Nuxt UI](https://img.shields.io/badge/Nuxt_UI-4-00DC82?logo=nuxt&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Drizzle_ORM-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)
![Tests](https://img.shields.io/badge/tests-Vitest-6E9F18?logo=vitest&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-B08D57)](LICENSE)

![The week plan on desktop](docs/screenshots/desktop-week.png)

</div>

> *Mise* comes from **mise en place**: everything prepared before you start
> cooking. The interface is in French.

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Accounts and security](#accounts-and-security)
- [Testing](#testing)
- [Deployment](#deployment)
- [Design](#design)
- [Roadmap](#roadmap)
- [License](#license)

## Features

**Plan the week**
- A 7-day board with breakfast, lunch and dinner; change a meal or its portions in two clicks.
- Daily and weekly totals of calories, protein, carbs, fat and cooking time.
- Each day measured against your own targets ("930 kcal short of your target").
- A new week starts as a copy of the previous one.

**Recipes and ingredients**
- Recipes with nutrition per serving, diet labels, tags and a cost per portion.
- An ingredient catalogue priced per kilo, litre or piece, grouped by store aisle.
- Search and filters: high protein, quick, vegetarian, gluten-free.

**Pantry and shopping**
- A pantry ("Réserve") that shows, for every ingredient, whether it covers the week or how much is missing.
- A shopping list built from the week's plan minus the pantry, in store-walk order, with subtotals per aisle, ticking that is remembered per week, and the estimated total.

**Profile and targets**
- Body, activity level, goal and pace give daily targets (Mifflin-St Jeor, activity factor, protein per kg of body weight), with every step of the calculation shown.
- Manual targets override any calculated value.
- Diet, allergies and foods to avoid, weekday cooking-time limit, weekly budget.

**Chef, the assistant**
- Suggests swaps from your own recipes: more protein, a lighter weekend, more variety, what you can cook with your pantry.
- Aims at your targets and respects your diet, foods to avoid and weekday time limit.
- Shows the impact before you apply anything; one click to apply, one to undo.
- Built-in rules by default; with an Anthropic API key, Claude writes the week suggestions (see [Chef on Claude](#chef-on-claude)).

**A household, not a single user**
- Accounts created by the family admin; no public sign-up.
- Everyone's recipes, plans, pantry and profile stay their own.

**Installable**
- Add it to a phone's home screen or install it on a computer: it opens in its own window, like an app.

## Screenshots

| Recipes | Chef |
| --- | --- |
| ![Recipes](docs/screenshots/desktop-recipes.png) | ![Chef](docs/screenshots/desktop-chef.png) |
| **Shopping list** | **Profile and targets** |
| ![Shopping list](docs/screenshots/desktop-shopping.png) | ![Profile](docs/screenshots/desktop-profile.png) |

On a phone, the same screens with a tab bar:

| Week | Recipes | Shopping | Profile |
| --- | --- | --- | --- |
| <img src="docs/screenshots/phone-week.png" alt="Week on a phone" width="200"> | <img src="docs/screenshots/phone-recipes.png" alt="Recipes on a phone" width="200"> | <img src="docs/screenshots/phone-shopping.png" alt="Shopping list on a phone" width="200"> | <img src="docs/screenshots/phone-profile.png" alt="Profile on a phone" width="200"> |

*Screenshots use a test account and the starter data.*

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | [Nuxt 4](https://nuxt.com) (Vue 3.5, Nitro server, server-side rendering) |
| Interface | [Nuxt UI 4](https://ui.nuxt.com) components and [Tailwind CSS 4](https://tailwindcss.com) classes, themed to the design system |
| State | [Pinia](https://pinia.vuejs.org) setup stores |
| Database | PostgreSQL with [Drizzle ORM](https://orm.drizzle.team) and versioned SQL migrations |
| Validation | [Zod 4](https://zod.dev) on every API input |
| Auth | [nuxt-auth-utils](https://github.com/atinux/nuxt-auth-utils) sealed sessions, scrypt password hashes |
| Language | TypeScript, `strict` |
| Tests | [Vitest](https://vitest.dev) and [@nuxt/test-utils](https://nuxt.com/docs/getting-started/testing) |
| Runtime | Docker (multi-stage image, non-root), Node 24 |

## Architecture

```
app/          Vue front end: pages, layouts, components, Pinia stores, composables
server/
  api/        Thin HTTP handlers: validate input, call a service, return the result
  services/   Business logic, always scoped to the logged-in user
    chef/     ChefAdvisor interface, the rule-based advisor and the Claude advisor
  db/         Drizzle schema, migrations and starter data
  middleware/ Session check on every /api route
  utils/      Config, database connection, validation, hashing, rate limiting
shared/       Types and pure functions used by both sides (nutrition, targets,
              shopping list, units, French labels and formats)
scripts/      Database creation, migrations, account creation
test/         unit/, nuxt/ (components and stores), integration/ (services, API)
```

- **One source of truth for calculations.** Nutrition totals, targets and the shopping list are pure functions in `shared/`, used by the server and the pages and unit-tested on their own.
- **Data isolation in the service layer.** Every service takes the user's id and filters on it; the integration tests prove that one account can neither read nor change another's data.
- **Pluggable assistant.** Chef's suggestions come from a `ChefAdvisor`; the API and screens don't depend on how suggestions are produced.
- **Codes in the database, French on screen.** Shelves, diets and tags are stored as stable codes and translated for display, so data and matching rules never depend on wording.

## Getting started

### Requirements

- Docker Desktop (recommended), or Node.js 24
- A PostgreSQL server reachable from your machine, or the bundled one (see below)

### Configuration

```bash
cp .env.example .env   # then fill it in
```

Every variable is documented in [`.env.example`](.env.example). `.env` is never committed
and never copied into an image.

### Chef on Claude

Chef runs on built-in rules. To let Claude write its week suggestions (more protein, a
lighter weekend, more variety), set `ANTHROPIC_API_KEY` in `.env` and restart the app.
`CHEF_MODEL` picks the model (default `claude-opus-5-5`).

- **What is sent:** the week's plan, your recipes (name, nutrition, cooking time, tags) and
  your daily targets. No name, e-mail, birth date or weight; recipes with foods you avoid
  are left out, and the foods themselves are never sent.
- **What is checked:** every swap Claude proposes must be one of your recipes, allowed by
  your diet, foods to avoid and weekday time limit; the totals are always Mise's own. A
  suggestion that fails is replaced by the rules' one.
- **When Claude can't answer** (no key, an error, a decline, over 30 s), Chef answers from
  its rules. Answers are kept in memory, so Claude is only asked again when the week, the
  recipes or the targets change: about $0.05 per change with Claude Opus 5.5.
- The tests never call the API: they blank the key.

### Run with Docker

```bash
npm run docker:up      # build, migrate and start → http://localhost:3000
npm run docker:logs    # follow the app's logs
npm run docker:down    # stop
```

`docker compose up` first runs a one-off `db-setup` service that creates the database if
needed and applies the migrations, then starts the dev server with live reload (your files
are mounted into the container). Inside the containers `POSTGRES_HOST` points to
`host.docker.internal`.

No PostgreSQL server? Set a free `POSTGRES_PORT` in `.env` and start the bundled one:

```bash
docker compose --profile local-db up -d
```

### Run without Docker

```bash
npm install
npm run db:setup       # create the database and apply migrations
npm run dev            # http://localhost:3000
```

### Create the first account

Nobody can sign up: create the admin once from a terminal. It asks for an email, a first
name and a password (typed hidden, stored only as a hash):

```bash
npm run docker:user:create -- --admin   # with Docker
npm run user:create -- --admin          # without Docker
```

Then log in and add the rest of the household from **Famille**.

## Accounts and security

- **Invitation only.** The admin creates each account; a temporary password is shown once and must be replaced at first login. The admin can reset a password or disable an account, but never sees anyone's meals or profile.
- **Sessions.** Sealed, HTTP-only cookies valid for 30 days. Changing or resetting a password, or disabling an account, ends the other sessions.
- **Passwords.** scrypt hashes, 12 characters minimum.
- **Brute force.** 5 failed logins lock an email for 15 minutes; failures are also counted per client address. Unknown emails and wrong passwords give the same answer and take the same time.
- **Isolation.** Every API route requires a valid session, every query is scoped to its user, and admin routes check the role on the server.

## Testing

```bash
npm run typecheck
npm test                    # unit + Nuxt component and store tests
npm run test:integration    # services, accounts, migrations and API on a real database
npm run test:all            # everything
```

The integration tests run against `POSTGRES_TEST_DB`, which they wipe and rebuild on every
run: never point it at real data. They start a production build of the app and cover login,
temporary passwords, session expiry, admin rights, rate limiting and isolation between
accounts.

To change the database schema, edit `server/db/schema.ts`, then:

```bash
npm run db:generate   # writes a migration to server/db/migrations
npm run db:migrate
```

## Deployment

Each version tag (`v1.2.3`) publishes two images to GitHub Container Registry, for amd64 and
arm64 (e.g. a Raspberry Pi), tagged `1.2.3`, `1.2`, `1` and `latest`:

- `ghcr.io/maelbel/mise`: the app;
- `ghcr.io/maelbel/mise-migrate`: creates the database if needed and applies the migrations,
  then exits. It also creates accounts (`node tools/createUser.mjs [--admin]`).

[`deploy/`](deploy) runs both behind Traefik (HTTPS with Let's Encrypt), with PostgreSQL:

```bash
cd deploy
cp .env.example .env    # then fill it in
docker compose up -d    # sets up the database, then starts Mise
docker compose run --rm db-setup node tools/createUser.mjs --admin
```

To upgrade, change `MISE_VERSION` in `.env`, then `docker compose pull && docker compose up -d`:
the new migrations are applied before the app restarts.

If Traefik already runs on the server, remove the `traefik` service and add `app` to
Traefik's network **as well as** the stack's own `default` network. Listing only Traefik's
network takes `app` off `default`, and logging in then fails with
`getaddrinfo ENOTFOUND postgres`:

```yaml
  app:
    # …
    networks:
      - default   # reaches postgres
      - traefik   # your Traefik's network
    labels:
      # …
      - traefik.docker.network=traefik

networks:
  traefik:
    external: true
```

Use your Traefik's real network name, and its entrypoint and certificate resolver names in
place of `websecure` and `le`.

Or build the app image yourself:

```bash
npm run docker:build:prod   # builds mise:latest
docker run --env-file .env -e POSTGRES_HOST=host.docker.internal \
  --add-host host.docker.internal:host-gateway -p 3000:3000 mise:latest
```

The production image contains only the built server and runs as the `node` user. Apply the
migrations (`mise-migrate`, or `npm run db:setup`) before starting it. Before opening it beyond your
own machine:

- set `NUXT_APP_SECRET` (at least 32 characters, e.g. `openssl rand -base64 32`): the server
  refuses to start without it;
- serve it over HTTPS so session cookies stay secure. On a trusted home network over plain
  HTTP, set `NUXT_SESSION_COOKIE_SECURE=false` instead;
- behind a reverse proxy, every request comes from the proxy's address, so the per-email login
  limit is the one that really applies.

### Install as an app

Over HTTPS (or on `localhost`), Mise can be installed: on Android, Chrome's menu › *Install app*;
on an iPhone, Safari's share menu › *Add to Home Screen*; on a computer, the install icon in the
address bar. Its service worker keeps only the app's own files (code, styles, fonts, icons) so it
opens fast; pages and `/api` always come from the server, so it needs the server to work. A new
deploy is picked up on the next launch. There is no service worker in development.

## Design

The interface follows the **Mael Belliard** design system: stone and limestone surfaces, ink
text and brass accents; Jost for text, Josefin Sans for titles and eyebrows, JetBrains Mono
for every figure; thin rules instead of boxes, corners of 4 px at most, no shadows or
gradients. Every screen works on a phone, with a tab bar and bottom sheets.

It is built from [Nuxt UI](https://ui.nuxt.com) components styled with Tailwind classes, with no
hand-written CSS in the screens. The design system lives in two places:

- `app/assets/css/main.css`: the colour palettes (limestone, brass, and oxblood for errors),
  fonts, the 4 px corner cap, no shadows, and the `--ui-*` colours Nuxt UI draws with.
- `app/app.config.ts`: how Nuxt UI components look by default (44 px buttons and fields,
  15 px text, messages as rules rather than boxes) and its icons, taken from the line icons
  in `app/assets/icons` (`i-mise-<name>`).

The logo is a prep bowl under a brass rule (*mise en place*), drawn like the line icons:
`public/logo.svg` (also the favicon) and `public/icon.svg`, the app icon on limestone. After
changing `icon.svg`, run `npm run icons:generate` to remake the PNG icons and `favicon.ico`; the
manifest and the service worker are set in `pwa.options.ts`.

Patterns used on several screens are small components in `app/components/common`
(`AppStatRow`, `AppToggle`, `AppEyebrow`, `AppLink`…). `md:` is the desktop layout, from 900 px.

## Roadmap

Planned next steps are tracked in [NEXT_STEPS.md](NEXT_STEPS.md).

## License

[MIT](LICENSE) © 2026 Mael Belliard
