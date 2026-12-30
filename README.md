# Prep & Progress

An offline, phone-friendly web app (installable PWA) for meal-prep macros, a dated food journal, gym training, weight tracking, and small weekly goals.

Works well on a Samsung Galaxy phone in Chrome or Samsung Internet, including folding phones. Cover screens stay a single column. The inner screen (about 600px wide and up) puts Today next to meal ideas, the journal next to its calendar, and recipe cards in two columns. A log or recipe sheet sits beside the list. If the browser reports a hinge (`viewport-segment-*`), that gap is left clear. Folding only changes the layout, so what you typed stays put. There is no backend — everything stays on the device (localStorage).

## Open it on your phone

This needs a small web server (not a raw `file://` link), so the food database, offline cache, and “Add to Home screen” can work.

On a computer, from this folder:

```bash
python3 -m http.server 8080
```

Then open `http://<your-computer-ip>:8080` on the phone (same Wi‑Fi). In Chrome, use the menu → **Add to Home screen** / **Install app**. After the first visit, the app works offline.

## What’s included

- **Today** — calorie and macro rings, meals you can log, jump into the journal
- **Journal** — calendar, a scrollable history with time / meal / food / portion / macros, daily totals vs targets, edit or delete entries, optional notes (hunger, mood, how you felt), re-log an entry or a whole meal, CSV export
- **Prep** — batch recipes with per-serving macros, then log servings to a day. **Containers** splits a batch into equal containers (or a container size) and can save or log one. **Shopping** turns a portion, days, meals, and people into a buy list you can copy
- **Recent** — the foods you logged most recently show first when you add food (Log a food sheet, the Foods tab, and Favorites). Tap a row to log it again with the same portion (Undo in the toast), tap the pencil to change the portion, the star to keep it, or × to remove it from the list
- **Favorites** — star a logged food, a recent item, or a meal prep, then log it in one tap from **Favorites & repeats**. That screen also copies yesterday (the whole day or one meal) onto the day you’re viewing, with Undo
- **Barcode** — from Log a food, scan with the camera, take a photo, or type the number. A match from the built-in list or Open Food Facts opens with per-serving and per-100 g macros and an editable amount. If it isn’t found, enter the label yourself and the barcode is saved for next time
- **Foods** — search USDA basics, fast-food restaurant items, and name-brand grocery products (with brand, serving size, and type badges); filter All / Restaurants / Grocery / Basic; optional online search and barcode lookup; add/import your own
- **Gym** — start or resume the session, then open plans, suggested workouts, library, history, and BJJ. Goal-based weekly plans, live set logging with warm-up ramps, supersets, and previous-session prefill, rest timer, screen wake lock, weekly muscle volume, post-workout summary, strength trend charts, plate calculator, exercise library and swaps, PRs / estimated 1RM, strength goals, optional tape measurements, and cardio stay available. A Coach card points to the Coach tab. Body-weight numbers come from the Weight tab. An optional training-day macro bump can raise Today’s targets.
- **Voice & photo** — mic and photo buttons on Today and Journal. Voice uses on-device speech when the browser (or the native wrapper) can hear you, then a local parser with an editable confirm step. Photos of meals, nutrition labels, or whiteboards use your Gemini key and are marked as estimates.
- **BJJ** — multi-week strength blocks that schedule around your mat days, partner drills with separate loads, and mat-session logging that counts toward weekly training load.
- **Health, meals, photos, partners, and habits** — phone-app Health sync for weigh-ins, steps, and heart rate, 1–7 day meal plans, private progress photos, opt-in training partners, and water/sleep/supplement reminders.
- **Coach** — its own tab. Pick gym days, BJJ mat days, and rest days, plus goal, sport, session length, equipment, and injuries. Coach builds each gym day’s full workout (exercises, sets, reps, and target weights from your logged history) and shows it ready to start. Swap or regenerate a day if you want. It also suggests grip, hip, conditioning, lagging-muscle, stall, or consistency changes with a short reason and one tap to accept. Works offline with local rules.
- **Weight** — weigh-ins, trend chart, 7-day average, progress to goal, and optional tape measurements
- **Plan** — weekly weight milestones at the pace you pick, habit checkoffs, gym sessions this week, and awards
- **You** (profile icon) — targets, units, light/dark theme, JSON backup import/export, and an optional Google AI Studio key for meal ideas
- **Meal ideas** — on Today, suggestions scaled to the macros you still have left (targets minus what is logged that day). Each idea shows the portion, ingredients with amounts, short steps, and macros, and logs in one tap. Built-in recipes work offline. New ideas can be generated with your own Gemini key (saved only in this browser)

Calories use the Mifflin-St Jeor equation and a cautious pace (about ½–1% of body weight, capped near 1 lb/week), with a floor of ~1,500 kcal (men) / ~1,200 kcal (women). These are estimates, not medical advice.

## Food database

Built from public-domain USDA FoodData Central data (CC0). Values are never invented; foods missing energy or macros are omitted.

| Dataset | Release | Included |
| --- | --- | --- |
| SR Legacy | April 2018 (`FoodData_Central_sr_legacy_food_csv_2018-04.zip`) | 7,793 basic foods, including 174 named chain items (McDonald's, Burger King, Wendy's, Taco Bell, Chick-fil-A, Subway, KFC, Popeyes, Pizza Hut, Domino's, Little Caesars, Papa John's, Arby's) and 160 generic “Fast foods” / “Restaurant” items |
| Foundation Foods | April 2026 (`FoodData_Central_foundation_food_csv_2026-04-30.zip`) | 237 unique foods (140 name overlaps with SR skipped; 92 omitted because energy/macros were missing) |
| Survey Foods (FNDDS 2021–2023) | October 2024 (`FoodData_Central_survey_food_json_2024-10-31.zip`) | 146 additional fast-food / restaurant items not already in SR (`data/restaurants.json`, ~34 KB) |
| Branded Foods | October 2026 (`FoodData_Central_branded_food_csv_2026-10-29.zip`) | 10,000 curated US grocery products from widely sold national and store brands, with brand name, label serving, and barcode when present (`data/grocery.json`, ~1.3 MB). Not the full branded database. |

**Offline total: 8,030 basic + 146 restaurant extras + 10,000 grocery = 18,176 foods.** Nutrient values are per 100 g. Restaurant and grocery items use the published serving size as the default portion when USDA provided one.

The October 2026 Foundation CSV archive was incomplete (no `food.csv` / `food_nutrient.csv` / `food_portion.csv`), so April 2026 was used instead.

If something isn’t in the offline list, search online (needs a connection). That lookup uses [Open Food Facts](https://world.openfoodfacts.org), a collaborative database under the Open Database License (ODbL), and caches matches on the phone. Barcode lookup uses the same source. On phones that support the Barcode Detection API (typically Android Chrome) the live camera uses that. On iPhone Safari and the Home Screen app, the same camera preview is decoded with a bundled ZXing-js library (loaded the first time you open the scanner). If the live camera is blocked or doesn’t work in the Home Screen app, use **Take a photo of the barcode**, or type the number. The decoder is loaded the first time you open the scanner (then cached offline). UPC-A, EAN-13, and EAN-8 are the most reliable; short UPC-E codes may need a photo retry or typing the number.

Rebuild (CSVs/JSON under `/tmp/usda`):

```bash
python3 scripts/build_foods.py
python3 scripts/build_catalog.py
```

Import your own foods with `data/import-template.csv` (`name,serving_name,serving_grams,kcal,protein,carbs,fat` — values are for that serving).

## Meal ideas

Open **Today** and use **Fits what’s left**, or **More ideas**. Pick breakfast, lunch, dinner, or snacks (and High protein, if you want). The portion is scaled so it fits a normal serving of that meal without going past the calories, carbs, or fat you still have left.

**Recipes** are built into the app (32 meals: breakfast, lunch, dinner, snacks, and high-protein plates). Ingredient macros come from USDA FoodData Central per 100 g, multiplied by the gram weight (`python3 scripts/build_recipes.py` rebuilds `data/recipes.json`). Your own meal preps are included in that list and scaled the same way. Tap **Recipe** for ingredients and steps, or **Log it** to add the scaled portion to the day you’re viewing.

**AI ideas** call [Google Gemini](https://ai.google.dev/gemini-api/docs/models) from the phone. In **You → Meal ideas**, paste a [Google AI Studio API key](https://aistudio.google.com/apikey) (the free tier is enough). The key is stored in `localStorage` under `prepProgress.aiKey.v1` and is not written into your journal, JSON backup, or cloud account. Nothing is sent until you tap **Generate ideas**. The request uses `gemini-3.5-flash-lite`, then `gemini-3.8-flash` or `gemini-flash-latest` if Google has retired that model. Gemini returns ingredient grams and macros; the app recomputes the totals and scales the portion the same way as a built-in recipe. With no key, AI ideas stay grayed out and the built-in list still works offline.

The app tracks one person — the profile in **You**. Suggestions use that person’s targets and the selected day’s log.

**Surprise me** (on Today, and on Meal ideas) draws a random built-in recipe or one of your preps when you do not want to choose. Re-roll picks another one right away. Filter by Any, Breakfast, Lunch, Dinner, or Snacks. The portion defaults to what still fits your macros; you can switch to a number of servings (¼ to 4) or Small / Regular / Large. The screen shows the recipe, ingredients, steps, and macros for that portion. **Log it** uses the same undo toast as other meals. **Include AI** is grayed out until a Gemini key is available; then re-roll stays instant and **New AI idea** asks Gemini for one extra recipe to mix in. Gemini runs only with the key you save in You. The app does not ship a default key and does not send requests through any other service.

## Goal time frame

In onboarding or **You**, pick a target date or a chip (8 / 12 / 16 / 24 / 36 / 52 weeks). The app estimates the weekly change and daily calorie adjustment, then labels the plan **Gentle**, **Moderate**, **Aggressive**, or **Too fast**. You can also pick a pace and we’ll suggest a date. If a plan is faster than about 1% of body weight per week (or 0.5% when gaining), or would push calories below a sensible floor (~1500 for men, ~1200 for women), you’ll get a recommended date you can apply in one tap. Faster plans add a couple of extra habits (steps, a bit more protein). These numbers are an estimate, not medical advice.

## Awards

The trophy in the header (and a section on **Plan**) opens streaks and badges. Logging, protein, weigh-in, and prep streaks show current and best. Badges cover firsts, 7/30/100-day logging streaks, progress toward your goal at a sustainable pace, weekly milestones, journal notes, and consistency levels/XP. Extreme deficits or too-fast weight change do not unlock goal awards. Unlocks are recomputed from your data (including after a backup import) and celebrate with a short toast — confetti is skipped when you prefer reduced motion.

## Cloud backup (optional)

The app works fully offline on your phone with no account. If you want a cloud backup, sign in with email from **You** (or the short prompt after setup). You can use a magic link, a 6-digit code, or email and password. After the first-login choice, later syncs merge per record (journal entries, weigh-ins, gym sessions, mat sessions) and queue while offline.

Setup for the hosted copy is in `supabase/SETUP.md` (SQL, Auth site URL, and the email template). Your journal, plan, gym log, and awards sync; the food databases stay on the device (online search results are cached locally, not synced).

## Color schemes

Choose a palette in **You → Appearance**. Each has a light and dark variant (or follow the system). Text colors meet WCAG AA contrast against backgrounds and cards.

| Palette | Accent (light) | Accent (dark) | Dark background |
| --- | --- | --- | --- |
| Terracotta (default) | `#BE5324` | `#E8926A` | `#171311` |
| Ocean | `#0C6E86` | `#2EB5C9` | `#0B171D` |
| Fresh | `#1B7A4A` | `#3DCA82` | `#0F1A14` |
| Midnight | `#5B45C6` | `#8B7CFF` | `#0D0B14` |
| Citrus | `#C45000` | `#FF9F3A` | `#1A140A` |

## iPhone / Safari

- Install: **Safari → Share → Add to Home Screen** (not Chrome on iOS).
- The app uses the 180×180 Apple touch icon, `viewport-fit=cover`, and safe-area padding for the notch and home indicator.
- Input fields stay at 16px so iOS won’t zoom on focus. Date and time use the native Safari pickers.
- Export uses the system Share sheet when possible; otherwise iOS opens the file in a new tab so you can Save or Share. `<input type="file">` imports work in Safari.
- The tab bar hides while the keyboard is open so it doesn’t jump over the form.
- Needs https or localhost for Add to Home Screen and offline use.

## Hosting (GitHub Pages)

The live app is [https://hullander28.github.io/prep-progress/](https://hullander28.github.io/prep-progress/). GitHub Pages deploys the `main` branch (root). It must be served over HTTPS for install and offline features.

## Tests

```bash
node tests/test_calc.js
node tests/test_achievements.js
node tests/test_sync.js
node tests/test_foods.js
node tests/test_catalog.js
node tests/test_recents.js
node tests/test_suggest.js
node tests/test_favorites.js
node tests/test_scaler.js
node tests/test_gym.js
node tests/test_voice.js
node tests/test_photo.js
node tests/test_rest_notify.js
node tests/test_bjj.js
node tests/test_coach.js
node tests/test_health.js
node tests/test_billing.js
node tests/test_mealplan.js
node tests/test_habits.js
node tests/test_partners.js
node tests/test_progress.js
python3 tests/test_surprise_ui.py
python3 tests/test_gym_ui.py
python3 tests/test_coach_ui.py
python3 tests/test_wellness_ui.py
python3 tests/test_gym_qa.py
python3 tests/test_barcode_scan.py
python3 tests/run_e2e.py
python3 tests/test_independence.py
python3 tests/test_paywall.py
node tests/test_comp_access.js
```

`tests/test_independence.py` walks the app and fails if a request leaves the allow-list: this origin, the Supabase project in `js/config.js`, Open Food Facts, and Google Gemini (only when a key is saved).

Phone-size screenshots (390×844) are in `screens/`.

## Limits

- Data stays on this device unless you export a backup or journal CSV. There is no account or cloud sync.
- USDA names can be long or formal (e.g. “Cereals, oats…”).
- Restaurant items come from published USDA SR and FNDDS data, not a live chain menu feed, so limited-time or very new items may be missing or slightly dated. Chipotle, Starbucks, and some other chains have little or no named USDA menu coverage; try online search, a barcode, or a custom food.
- The grocery list is a curated subset of USDA Branded Foods (popular US brands), not every product on the shelf. Online search and barcodes fill gaps when you have a connection.
- Offline use requires one successful load over http(s). `file://` will not register the service worker.
- Meal ideas follow the single profile in **You**. AI recipes need your own Google AI Studio key and a connection; the key never leaves this browser except when you generate ideas.
