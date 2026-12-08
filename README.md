# Lexora

**Minimum effort. Maximum retention.** A personal, local-first vocabulary workspace for IELTS Academic, SAT and general English.

## Run locally

Node.js 22 or newer is required.

    npm install
    npm run dev

Open http://localhost:3000. Run the checks with:

    npm run typecheck
    npm run lint
    npm test
    npm run build
    npx playwright install chromium
    npm run test:e2e

The Next.js static export is generated into out/. Import this repository into Vercel using the Next.js preset, or serve out/ over HTTPS on a static host. No secrets or environment variables are required. The service worker is registered only in production.

## Implemented in v0.2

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

The scheduler uses explicit intervals rather than claiming to implement FSRS: Again = 10 minutes; Hard = 1 hour for learning or at least 1 day for review; Good = 1 day initially or twice the current review interval; Easy = 4 days initially or 2.7 times the current interval (capped at 365 days). All attempts are saved. Writing self-assessment does not change the review schedule. New-word caps apply to the scheduled queue, not voluntary practice. The sustained-recall metric is a heuristic, not measured retention probability.

## Data and privacy

No account, backend or external dictionary is required. Vocabulary and history live in the current browser's IndexedDB. A write is acknowledged only after the transaction commits. Concurrent-tab edits are rejected rather than silently overwritten. Download regular JSON backups; clearing browser storage deletes local data. Backups are validated and replace the workspace only after confirmation.

## Known limitations and next steps

No dictionary/AI enrichment, cloud sync, automatic writing feedback, FSRS, external pronunciation provider, or cross-device account yet. Paraphrases and word families use user-curated content and self-assessment; context exercises require an exact word in a saved example. Mixed practice prioritizes recorded weaknesses; it does not infer language proficiency. CSV exports the two required fields only; use JSON for full fidelity. Session time estimates are approximate. Pronunciation and installation availability depend on the browser. Desktop and mobile Chromium end-to-end smoke tests are included; offline shell behavior, real-device usability, accessibility and other browsers still require verification. A dependency lockfile should be generated after installing dependencies. No IELTS score guarantee is implied.
