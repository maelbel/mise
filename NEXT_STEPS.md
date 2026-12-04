# Next steps

Last updated: 2026-12-04. Repository: https://github.com/maelbel/mise (private).

## Done: the app in the "Mael Belliard" design, in French

Every screen follows the Mise canvas boards (desktop and phone): tokens,
Jost / Josefin Sans / JetBrains Mono, rules instead of boxes, 4 px corners,
header nav on desktop and tab bar on phones. Copy, dates ("Semaine du 16 au
22 novembre"), prices ("4,32 €"), Chef's suggestions and server messages are
in French. Stored codes (shelves, diets, tags, difficulty) stay in English
and are shown in French (`shared/utils/labels.ts`).

Checked with screenshots of every page at 1440 px and 390 px (headless Edge,
test database, throwaway account), compared with the boards; typecheck and
101 tests pass.

Known differences with the boards, on purpose:

- **Ingrédients**: "Ajouter un ingrédient" opens a dialog instead of a side
  panel, so the table keeps the full width.
- **Chef**: with a profile, the protein swap can pick a different recipe than
  the board shows (e.g. the burger rather than the salmon pasta for a
  2,320 kcal target), because the thresholds now follow your targets.

## Done: editing recipes and ingredients

"Modifier la recette" in a recipe's details and a pencil on each ingredient
row open the same forms as creation, filled in. Planned meals, stock and the
shopping list follow the change, since they point to the recipe or ingredient
itself. An ingredient's unit is fixed once a recipe or the pantry uses it
(their quantities are counted in that unit); its name, aisle and price can
always change. Deleting stays out of scope.

Use it to translate the data created before the switch to French (e.g. your
5 starter recipes). Renaming an ingredient also changes what Chef's "foods to
avoid" match, since they compare names.

## Done: typing the stock on the Réserve page

The amount between − and + is now a field: type it in the ingredient's own
unit (g, mL, pieces, tablespoons), with a comma or a dot, and it saves on
Enter or when you leave the field. Escape cancels; an amount that isn't a
number between 0 and 1 000 000 isn't saved and the field goes back. The
buttons still move by 100 g / 100 mL or by 1.

## Done: Nuxt UI and Tailwind CSS

Every screen is built from Nuxt UI 4 components with Tailwind CSS 4 classes;
no `<style>` blocks are left and `main.css` holds only the theme. The design
system is the Nuxt UI theme: palettes, fonts, 4 px corners and no shadows in
`app/assets/css/main.css`, component defaults and icons in `app/app.config.ts`.
Shared patterns are small components in `app/components/common`.

Checked step by step with screenshots of every page and dialog at 1440 px and
390 px (headless Brave, test database), compared with screenshots taken
before the migration: the screens look the same, within a pixel or two.
Typecheck and all 120 tests pass.

What changed on purpose:

- **Dropdowns** (difficulty, aisle, unit, ingredient, cooking time) are Nuxt
  UI menus instead of the browser's own lists.
- **The recipe sheet on phones** is a drawer that can also be swiped down.
- **Buttons and rows** get a light hover colour on desktop.
- **Links** are only the brass underlined ones (AppLink); the others are
  buttons.

## Done: profile tabs and the save bar (#5)

The profile has two tabs, **Nutrition** and **Compte**; the open one is in the
URL (`/profile?tab=compte`). While Nutrition has unsaved changes, its tab says
"non enregistré" and a dark bar offers Annuler (back to the saved values) and
Enregistrer: under the form on desktop, fixed above the tab bar on phones.
"Enregistrer le profil" is disabled when there is nothing to save. Edits stay
when switching tabs. Admins see a note in Compte that they manage accounts
without access to the others' meals or profiles.

What differs from the boards, on purpose:

- **No Magasins tab** until the Carrefour link (#3) is settled.
- **The page title stays "Profil"**; the board shows the user's name (see #8).

Checked with screenshots at 1440 px and 390 px (headless Brave, test
database, throwaway account). Typecheck and all 132 tests pass.

## Done: Chef's tip on the phone's week screen (#6)

Under the day's totals, a line shows "CHEF" and Chef's finding ("Vos dîners
de semaine sont vos repas les moins riches en protéines."). It unfolds into
the rest of the explanation, each swap, the protein and kcal totals, and
"Appliquer N changements"; applying folds it back, shows the usual "Chef a
appliqué… · Annuler" message, and the tip moves on to Chef's next finding.
Each suggestion now carries that one-sentence `summary`; its full text still
starts with it. The desktop panel and the tip share the same apply logic.

On purpose, the button keeps the app's "Appliquer N changements" rather than
the board's "Appliquer à ma semaine", so phone and desktop say the same.

Checked with screenshots at 390 px and 1440 px (test database), including
applying from the tip and from the desktop panel. Typecheck and all 137
tests pass.

## Done: password rules as a live checklist (#7)

The password change in Profil › Compte now shows the same rules as the first
login, ticked off while typing: "Au moins 12 caractères" and "Les deux mots
de passe correspondent" (one `PasswordRules` component for both). Screen
readers hear each rule's state ("respectée" / "pas encore respectée").

Also fixed: on the first login, the rules' ticks never appeared. Icons not
drawn by the server come from Nuxt Icon's `/api/_nuxt_icon/` route, which the
auth middleware refused to accounts with a temporary password (and to anyone
logged out). That route now stays open, like `/api/_auth/`; it only serves the
app's own icons.

On purpose, the profile form shows both rules under "Confirmez-le", like the
first login, rather than the board's length rule alone.

Checked with screenshots at 390 px and 1440 px (test database), on both forms.
Typecheck and all 142 tests pass.

## Done: small wording and layout differences (#8)

- **Dialog titles** when adding: "Ajouter une recette" and "Ajouter au
  catalogue" (editing keeps "Modifier…").
- **Recipe form:** "Ingrédients par portion".
- **Profile header:** your initial, "Mon compte", your first name as the
  title, then your age (with a birth date), your e-mail and "administrateur de
  la famille" for the admin. The sentence "Mise s’en sert pour calculer…" opens
  the Nutrition tab on desktop.
- **Réserve on phones:** one line, "3/12 besoins couverts", beside "Masquer
  les vides", instead of the three figures (still on desktop).

On purpose, **Famille on phones** keeps each member's status, last login and
buttons in the row rather than the board's sheet opened by a tap: the same
information, one tap less, and the rows fit at 390 px.

Checked with screenshots at 1440 px and 390 px (test database). Typecheck and
all 145 tests pass.

## Done: exporting the shopping list (#14)

Courses has an "Exporter" menu next to "Tout décocher":

- **Copier la liste:** the list as text (the week, then each aisle with
  "Banane — 7 pièces" lines), ready to paste into a note, a message or a
  store's search box. The button says "Liste copiée" for a moment.
- **Partager:** the same text through the device's share sheet, only where
  the browser can share (phones, and Chromium on Windows).
- **Imprimer:** the browser's print dialog, with a print layout: no header,
  tab bar, figures or buttons, ticked items left out, aisles in two columns
  with empty tick boxes.

Ticked items are left out of the text and the print. The menu is disabled
when nothing is left to buy.

Checked with screenshots at 1440 px and 390 px and in print mode (test
database), including what lands on the clipboard. Typecheck and all 152 tests
pass.

## Done: dark theme (#9)

The app follows the device's light or dark setting. Profil › Compte ›
Apparence lets you pick Système, Clair or Sombre instead; the choice is kept
by that browser.

The dark values are the design system's: page `#0E0F11`, surface `#16181B`,
text `#E9E4DA`, secondary text `#A8A398`, rules `#2A2D33`, control borders
`#6B6F77`, accent `#C9A66B`. The main buttons, the selected day and the
initial turn light with dark text, as the design system's main button does.
The ink panels (day totals, targets, phone Courses summary, login, profile
save bar) stay dark in both themes: they use a "panel" colour, ink in light
and the dark surface in dark. Native controls (date picker, scrollbars) follow
the theme. Printing always uses the light theme.

On purpose, errors in dark use a lighter red (`#D8877A`) until #10 settles
the error colour.

Checked with screenshots of every page at 1440 px and 390 px in dark (test
database), light still as before, and printing from dark. Contrast of every
text and background pair is checked in `test/unit/theme.test.ts`. Typecheck
and all 168 tests pass.

## Done: Chef on the Claude API (#12)

With `ANTHROPIC_API_KEY` set in `.env`, Claude (Claude Opus 5.5, or
`CHEF_MODEL`) writes Chef's three week suggestions: more protein, a lighter
weekend, more variety. "Que cuisiner maintenant ?" stays with the rules.
Without a key, nothing changes: Chef runs on its rules.

- Claude answers in a fixed JSON format; Mise checks every swap (your
  recipe, the planned meal, diet, foods to avoid, weekday time) and computes
  the totals itself. A suggestion that fails a check falls back to the rules'.
- Sent: the plan, your recipes (name, nutrition, time, tags) and your daily
  targets. Not sent: name, e-mail, birth date, weight, foods to avoid (recipes
  with them are left out).
- No key, an error, a decline (after the API's own fallback model) or 30 s
  without an answer: Chef answers from its rules.
- Answers are kept in memory: Claude is only asked again when the week, the
  recipes or the targets change.
- The week and Chef pages no longer wait for Chef: "Chef réfléchit…" shows
  until it answers, and stale suggestions disappear while it recomputes.

Typecheck and all 186 tests pass; the tests use a fake Claude and blank the
key, so they never call the paid API.

## To check yourself

- [ ] Look at it on your phone. The screenshots can't show touch, scrolling
      feel or your phone's own date picker (headless Edge showed dates as
      MM/DD/YYYY; a French browser shows DD/MM/YYYY). Also check the stock
      field on the Réserve page: that the decimal keypad opens and that
      the row still fits next to long ingredient names. Since the move to
      Nuxt UI, also try the dropdowns and swiping the recipe sheet down.

## From the design (not started, each needs its own approval)

What the Mise canvas boards show that the app doesn't have yet:

- **Carrefour account in Profil › Magasins** ([#3](https://github.com/maelbel/mise/issues/3)).
  Starts by checking that Carrefour's official access exists and can be used.
- **Filling the Carrefour cart from Courses** ([#4](https://github.com/maelbel/mise/issues/4)),
  after #3.

## Afterwards (not started, each needs its own approval)

- **Error colour** ([#10](https://github.com/maelbel/mise/issues/10)). Needs a value for each theme: the dark
  theme uses `#D8877A` for now. The design system has none; the app uses a deep red
  (`--c-danger: #8a2b1d`) for errors only. Add it to the design system or pick
  another.
- **Chef's thresholds** ([#11](https://github.com/maelbel/mise/issues/11)). Decide whether a weekday dinner like the burger should
  be proposed for protein, or whether Chef should prefer lighter swaps.
- **Hosting for the family** (you said you'd handle it): set `NUXT_APP_SECRET`,
  serve over HTTPS (or `NUXT_SESSION_COOKIE_SECURE=false` on a plain-HTTP home
  network), see the README's deployment section.
- **Backup.** The dump taken before the accounts migration sits in a temporary
  folder; move it somewhere permanent if you want to keep it.
