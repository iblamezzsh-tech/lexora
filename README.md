# Lexora

**Minimum effort. Maximum retention.** A personal, local-first vocabulary workspace for IELTS Academic, SAT and general English.

## Run locally

Node.js 22 or newer is required.

    npm ci
    npm run dev

Open http://localhost:3000. Run the checks with:

    npm run typecheck
    npm run lint
    npm test
    npm run build
    npx playwright install chromium
    npm run test:e2e

The Next.js static export is generated into out/. Import this repository into Vercel using the Next.js preset, or serve out/ over HTTPS on a static host. No secrets or environment variables are required. The service worker is registered only in production.

## Implemented in v0.5

- Redesigned editorial Today workspace, inline capture, curated 20-word Academic essentials pack with optional suggestions, goal ring and focused study layout.
- Six connected workspace sections, responsive light/dark/system themes.
- Fast vocabulary capture, editable optional context fields, duplicate sense detection, filtering, favorites, bulk deletion and collection management.
- CSV/TSV/two-column text import, CSV vocabulary export and complete versioned JSON backups.
- Classic recall, typed reverse recall, strict spelling with edit differences, contextual completion, context-aware self-checked paraphrasing, word families, writing self-assessment, and mixed practice.
- Local IndexedDB persistence with atomic revision checks, deterministic intervals, review history, daily new-word cap for scheduled sessions, and resumable session position.
- Real metrics from attempts, daily distinct-word goals, streak, accuracy, spelling omissions and weaknesses.
- Browser speech synthesis, keyboard review shortcuts, responsive navigation, PWA manifest and app-shell caching.

## Architecture

app/ contains the Next.js shell and design tokens; components/ contains workspace views and study controls; lib/model.ts contains the pure learning and scheduling functions; lib/storage.ts owns IndexedDB transactions and import validation; public/ holds static app-shell assets; tests/ contains unit tests.

The scheduler uses ts-fsrs 5.2.3 (FSRS-6), with 90% target retention, no random interval fuzzing and a 365-day maximum interval. Existing review history is replayed to initialise memory parameters while preserving existing due dates. Failed recall adds one retry to the current session. All attempts are saved. Writing self-assessment does not change the review schedule. New-word caps apply to the scheduled queue, not voluntary practice. The sustained-recall metric is a heuristic, not measured retention probability.

## Data and privacy

No account, backend or external dictionary is required. Vocabulary and history live in separate IndexedDB stores (schema v2); migration preserves the old snapshot, and a daily recovery snapshot is saved locally before the first write of each day. These local snapshots do not protect against clearing browser data. A write is acknowledged only after the transaction commits. Concurrent-tab edits are rejected rather than silently overwritten. Download regular JSON backups; clearing browser storage deletes local data. Backups are validated and replace the workspace only after confirmation.

## Known limitations and next steps

Optional English dictionary lookup uses Free Dictionary API and sends only the chosen term on explicit request; results are editable and attributed. No automatic translation, AI writing feedback, cloud sync, external pronunciation provider, or cross-device account yet. Paraphrases and word families use user-curated content and self-assessment; context exercises require an exact word in a saved example. Mixed practice prioritizes recorded weaknesses; it does not infer language proficiency. CSV exports the two required fields only; use JSON for full fidelity. Session time estimates are approximate. Pronunciation and installation availability depend on the browser. Desktop and mobile Chromium end-to-end smoke tests are included; offline shell behavior, real-device usability, accessibility and other browsers still require verification. Dependencies are locked with package-lock.json and CI uses npm ci. The build generates a content-versioned offline cache manifest. No IELTS score guarantee is implied.

### Skill-aware learning
Separate FSRS state per recall mode, explicit spelling alternatives, structured word-family questions and multiple collection memberships are backward compatible with older backups. The aggregate due queue remains unchanged. Pronunciation uses the selected browser voice language; it is not an external audio service.

Writing activation now offers transparent local surface checks (saved target form, length and punctuation). It does not provide AI or grammar scoring. Multiple tabs broadcast committed revisions; concurrent writes still use optimistic revision checks.

### Quality checks
The CI suite includes targeted axe-core accessibility rules, desktop and mobile Chromium end-to-end tests, and basic capture/persistence smoke tests in Firefox and WebKit. These checks are not a full WCAG or real-device certification. Timed sessions stop after the answer crossing the selected time budget; short queues may finish early. Existing data remains local.

Scheduled mixed review now considers both aggregate and individual skill due dates. New words begin with recognition; timed attempts retain session identity and active study time for review summaries. Changing context or grammatical content invalidates the affected skill memory.

### Release updates
Daily review selects overdue skills as well as recognition, and review summaries retain session IDs and active time. Offline releases install in the background and wait for the user to activate an update outside a study session. Older cached assets are retained for one generation. Browser-cleared data still requires an external backup. No AI grading or cloud service is implied.

Local recovery can restore a valid snapshot directly from Settings; a new recovery copy is written before every explicit workspace replacement. The large-library regression covers a 5,000-word import, validation, and daily queue on the CI runner; it is not a real-device speed measurement.

### v0.6 curriculum and recovery
Recognition unlocks reverse recall and spelling; successful production unlocks eligible context, paraphrase and family exercises. Recent errors are weighted more heavily. Target retention is configurable for future reviews. Every write is validated; the boot error screen supports restoring a valid local snapshot or importing an external backup while retaining damaged records. Offline updates retain two prior asset-cache generations and can serve old hashed chunks.

### Exam Studio and insights
Five optional original study collections include 40 entries and 16 original multiple-choice reading/context exercises. Progress distinguishes first attempts from retries and objective checks from self-assessment. Spelling patterns are deterministic, not AI assessment. Vercel deployment includes security headers and CI runs a separate production dependency audit.

Optional MyMemory translation lookup sends the entered term only after an explicit language button click. Suggestions may be wrong or quota-limited; manual entry and offline collections work without it. No email, key or paid plan is configured. See https://mymemory.translated.net/doc/spec.php and https://mymemory.translated.net/doc/usagelimits.php. Live service availability is not guaranteed.

PWA builds generate raster app icons and maskable/Apple touch icons offline. The service-worker generator is covered by a deterministic release lifecycle test.
