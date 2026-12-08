# Lexora 0.6 release quality notes

## Delivered
- Staged curriculum: recognition → reverse recall and spelling → eligible context, paraphrase, family skills; legacy history seeds the curriculum without fabricating attempts.
- Configurable FSRS retention, recency-weighted weaknesses, independent skill reviews.
- Original exam studio: 40 multilingual vocabulary entries, five optional collections, 16 authored multiple-choice exercises with rationales.
- Opt-in external dictionary and translation suggestions, editable and attributed; no credentials or paid services required.
- Validated transactions and direct recovery from damaged workspace records, with preservation of raw damaged records.
- First-attempt analytics, separate objective/self-assessed results, spelling patterns, recent weak-skill recommendations.
- Bounded vocabulary pagination, search focus, draft preservation, native accessible custom dialogs for collection and vocabulary actions.
- Versioned offline cache, older hashed chunk fallback, generated PWA icons, Vercel static-host security headers.
- Automated dependency audit, dependency update configuration, cross-browser tests, six-page light/dark contrast and layout checks, consistent Prettier formatting.

## Verification and scope
See the GitHub Actions runs attached to the exact commit for the current result. Visual checks use synthetic demo data on desktop Chromium and emulated mobile Chromium. Firefox/WebKit smoke tests do not constitute full browser or real-device certification. External provider integration tests use mocked responses; network availability and translation quality are not guaranteed.

## Remaining product boundaries
Local-first storage is intentional; there is no authentication or cloud synchronisation. Export a backup outside the browser to protect against device loss. Semantic grading of open-ended paraphrases and full grammar/speaking scoring are not implemented; curated answer explanations and local surface checks are not AI assessment. No official IELTS/SAT exam questions or score forecasts. Full interface localisation, real-device Lighthouse/Core Web Vitals verification, and live deployment acceptance remain outside the verified release scope. Vercel config is ready for deployment but does not itself create a deployed project.
