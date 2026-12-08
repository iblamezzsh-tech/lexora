# LEXORA — INTELLIGENT VOCABULARY LEARNING PLATFORM

## 01. Role and mission

Act as a senior full-stack engineer, product designer, UX architect, interaction designer and educational technology specialist.

Design and develop a complete, production-quality vocabulary-learning web application called **Lexora**.

The application must combine effective vocabulary acquisition, active recall, spaced repetition, contextual learning and an exceptionally frictionless user experience.

This is not a generic flashcard website, a landing page, or a visual demonstration. It must be a genuinely functional educational product that users can rely on every day.

The primary use cases are IELTS Academic, Digital SAT and general English vocabulary development.

## 02. Product philosophy

**Minimum effort. Maximum retention.**

The platform is intended for ambitious students who struggle with consistency, motivation and traditional memorisation techniques.

The experience must make starting a study session easier than postponing it.

Core principles:

- Adding vocabulary must take only a few seconds.
- Studying should require as few clicks as possible.
- Users should never feel overwhelmed by unnecessary information.
- Learning must be personalised according to actual performance.
- The application should reward consistency rather than meaningless activity.
- Vocabulary should be understood in context, not simply memorised as isolated translations.
- Every interface element must serve a meaningful purpose.

Do not overload the MVP with unnecessary social features, advertisements, subscriptions or complicated onboarding.

## 03. Core user experience

Design the following primary navigation structure:

- Today
- Vocabulary
- Practice
- Collections
- Progress
- Settings

Every section must be fully implemented, responsive and connected to real application data.

The primary user journey:

1. The user encounters an unfamiliar English word while reading.
2. The user opens Lexora and adds the word.
3. The user enters its translation or definition, or requests optional automatic suggestions.
4. The platform saves the vocabulary item.
5. The item becomes available for a learning session.
6. The user completes active-recall exercises.
7. The platform schedules future reviews according to performance.
8. The user gradually develops both passive recognition and active vocabulary.

Optimise this entire journey to minimise friction.

## 04. Today — Personal learning workspace

Create a calm, focused dashboard that immediately answers:

**What should I study today?**

Display:

- Words due for revision.
- New words available.
- Daily learning goal.
- Estimated study duration.
- Current study streak.
- Recently added vocabulary.
- Difficult words requiring attention.
- A compact weekly activity visualisation.

The primary action must be **Start learning** or **Continue learning**.

Include a prominent **5-minute session** option for users with limited time or motivation.

Do not make the dashboard resemble a generic SaaS analytics template. Learning must be the central experience, not statistics.

## 05. Quick Add — Vocabulary capture

Create an exceptionally fast vocabulary input system.

Required fields:

- English word or phrase.
- Translation or English definition.

Optional fields:

- Part of speech.
- Pronunciation and IPA.
- Uzbek translation.
- Russian translation.
- English definition.
- Synonyms.
- Antonyms.
- Example sentences.
- Common collocations.
- Word family.
- Source.
- Collection.
- Personal notes.

Only the two required fields should initially be visible. Additional fields should appear through progressive disclosure.

Support:

- Keyboard-first entry.
- Enter to save when appropriate.
- Save and add another.
- Inline editing.
- Duplicate detection.
- Multiple meanings of the same word.
- Bulk vocabulary entry.
- CSV and TSV import.
- Vocabulary export.
- Validation and clear error messages.

Example bulk input:

mitigate — kamaytirmoq  
substantial — sezilarli  
deteriorate — yomonlashmoq  
allocate — ajratmoq

Preserve meaningful spelling, punctuation and grammatical forms.

Allow users to add phrases and collocations, not only individual words.

## 06. Intelligent vocabulary enrichment

Introduce an optional automatic enrichment feature.

When a user enters an English word, offer suggested:

- Clear English definitions.
- Uzbek and Russian translations.
- Part of speech.
- Pronunciation.
- Natural example sentences.
- Relevant synonyms and antonyms.
- Academic collocations.
- Word-family variations.
- Appropriate usage contexts.

Example:

**Mitigate**

Part of speech: Verb

Definition: To make something less severe, harmful or serious.

Uzbek: Salbiy ta’sirni kamaytirmoq, yumshatmoq.

Synonyms: Alleviate, lessen, reduce.

Collocations: Mitigate risks, mitigate damage, mitigate the effects.

Example: Governments must implement effective policies to mitigate the consequences of climate change.

All generated suggestions must be editable before saving.

If an AI or dictionary API is unavailable, manual vocabulary creation must remain fully functional.

Never fabricate dictionary sources, translations, official IELTS classifications or AI-generated results.

Do not expose private API keys in the browser.

## 07. Flashcard learning experience

Build a premium two-sided flashcard system.

### Front side

Display:

- English word.
- Optional pronunciation.
- Optional part of speech.
- Pronunciation playback button.

Do not reveal the answer before the user attempts recall.

### Back side

Display:

- Selected translation.
- English definition.
- Example sentence.
- Useful synonyms.
- Important collocations.

Use a sophisticated but restrained card-flip animation.

The transition must feel smooth, natural and responsive.

Support keyboard shortcuts:

- Space: reveal or hide the answer.
- 1: Again.
- 2: Hard.
- 3: Good.
- 4: Easy.
- Escape: exit or pause the session.

Include touch gestures and visible controls on mobile devices.

After revealing the answer, allow users to rate recall difficulty:

- Again — I could not remember.
- Hard — I remembered with difficulty.
- Good — I remembered correctly.
- Easy — I remembered immediately.

Store the rating and calculate the next review date.

Prevent accidental double submissions and preserve progress if the page is refreshed.

## 08. Spaced repetition engine

Implement a genuine spaced repetition system rather than random flashcard selection.

Use a well-documented scheduling approach, such as FSRS, or a transparent and thoroughly tested interval-based algorithm.

The system must:

- Track individual vocabulary performance.
- Calculate future review dates.
- Prioritise overdue and difficult words.
- Distinguish new, learning and review-stage vocabulary.
- Increase intervals after successful recall.
- Reduce intervals after unsuccessful recall.
- Preserve complete review history.
- Support configurable daily new-word limits.
- Avoid overwhelming users with excessive review sessions.

All progress must persist across sessions.

Review scheduling must be deterministic, testable and reliable.

Clearly distinguish words that are familiar from words that demonstrate sustained retention over multiple reviews.

## 09. Practice modes

Create several genuinely different interactive learning modes.

### Mode A — Classic Flashcards

English-to-meaning active recall.

### Mode B — Reverse Recall

Show a translation or definition and ask the user to recall the English word.

This mode should develop active vocabulary for Writing and Speaking.

### Mode C — Spelling Challenge

Present the meaning or pronunciation and require the user to type the English word.

Highlight exact spelling errors.

For example:

Incorrect: goverment

Correct: government

Explain missing, additional or misplaced letters.

Support a strict spelling mode without automatically correcting answers before submission.

### Mode D — Paraphrasing

Present a word or expression and require the user to identify an appropriate equivalent.

Examples:

- Allocate resources → Provide funding.
- Play a leadership role → Provide direction.
- Pose a threat → Represent a danger.

Ensure that alternatives are equivalent within the supplied context rather than treating every synonym as interchangeable.

This mode is particularly important for IELTS Reading and Listening.

### Mode E — Contextual Completion

Display natural sentences with a missing vocabulary item.

Example:

Governments must ______ the adverse effects of climate change.

Expected answer: mitigate.

Train users to identify grammatical patterns, collocations and contextual meaning.

### Mode F — Word Families

Practise related grammatical forms.

Example:

- Analyse — verb.
- Analysis — noun.
- Analytical — adjective.
- Analytically — adverb.

Also cover countable and uncountable nouns, singular/plural forms and irregular word transformations.

### Mode G — Writing Activation

Ask users to produce natural sentences using selected vocabulary.

When optional AI assistance is available, provide feedback on:

- Accuracy of meaning.
- Grammatical correctness.
- Collocation.
- Naturalness.
- Appropriate register.

Never encourage unnecessarily complicated vocabulary merely because it appears advanced.

### Mode H — Mixed Challenge

Generate a short personalised session using the user's weakest vocabulary items and learning modes.

All practice activities must use real saved vocabulary and validated exercise data. Do not present fake questions or fabricated feedback.

## 10. IELTS and SAT integration

Create dedicated learning categories for:

- IELTS Reading.
- IELTS Writing.
- IELTS Listening.
- IELTS Speaking.
- SAT Reading and Writing.
- General English.

Allow users to organise vocabulary into custom collections.

Suggested collections:

- Academic vocabulary.
- Economics and business.
- Education.
- Environment.
- Technology.
- Psychology.
- Politics and society.
- Health.
- Reading paraphrases.
- Writing collocations.
- Difficult spelling.
- SAT vocabulary.

Allow vocabulary to be associated with specific sources, such as:

Cambridge IELTS 10 — Test 4 — Passage 2.

Include contextual notes explaining how a word appeared in its original passage.

Do not claim that memorising particular vocabulary guarantees an IELTS band score.

## 11. Anti-procrastination system

Design learning for users who frequently lack motivation.

Introduce three session lengths:

- Quick session — approximately 2 minutes.
- Daily session — approximately 5 minutes.
- Deep session — approximately 15 minutes.

Allow users to begin immediately without configuring anything.

Include an optional daily minimum goal, such as reviewing five words.

If a user misses a day, encourage continuation without punitive messages or destroying their sense of progress.

Avoid manipulative notifications, excessive gamification and artificial urgency.

The objective is sustainable learning.

## 12. Vocabulary library

Create an elegant, searchable personal dictionary.

Include:

- Instant search.
- Alphabetical sorting.
- Difficulty filters.
- Collection filters.
- Recently added vocabulary.
- Review status.
- Favourite words.
- Bulk selection.
- Edit and delete actions.
- Duplicate management.

Provide both card and compact table views.

Every vocabulary entry should have a detail view containing its complete information and learning history.

The library must remain usable with thousands of entries.

Confirm destructive operations and provide undo where practical.

## 13. Progress and analytics

Create meaningful, data-driven learning analytics.

Display:

- Total vocabulary saved.
- Words reviewed.
- Words due.
- Long-term retention indicators.
- Daily and weekly activity.
- Accuracy by practice mode.
- Most frequently missed words.
- Spelling error patterns.
- Performance by collection.
- Review consistency.

Create a dedicated **Weaknesses** section.

Example insights:

- You frequently misspell words containing double consonants.
- You recognise translations but struggle with reverse recall.
- Your accuracy in contextual completion is lower than in flashcards.

Only display insights supported by actual recorded performance.

Do not invent statistics, progress percentages or learning achievements.

## 14. Visual identity and design direction

Design Lexora using the following artistic direction:

**Apple-inspired minimalism × editorial typography × premium educational workspace.**

The product should feel sophisticated, calm, intellectual and contemporary.

Avoid:

- Generic dashboard templates.
- Excessive gradients.
- Cheap-looking glassmorphism.
- Overly colourful educational illustrations.
- Excessive rounded containers.
- Unnecessary badges.
- Cartoon mascots.
- Distracting background animations.
- Interfaces that look automatically generated.

Use intentional whitespace, strong typography, restrained colours and clear visual hierarchy.

Suggested palette:

Light mode:
- Warm ivory background.
- Graphite typography.
- Muted violet accent.
- Subtle neutral surfaces.

Dark mode:
- Deep charcoal background.
- Soft off-white typography.
- Refined violet accent.
- Carefully differentiated surface levels.

Treat these colours as a starting direction, not an inflexible limitation.

Both themes must receive equal design attention.

## 15. Motion and interaction design

Every interaction should feel polished.

Include:

- Smooth flashcard transitions.
- Subtle page transitions.
- Responsive button feedback.
- Animated progress indicators.
- Refined input focus states.
- Keyboard navigation.
- Natural modal transitions.
- Skeleton loading states where appropriate.
- Helpful empty states.

Motion must improve clarity and usability rather than delay the user.

Respect reduced-motion preferences.

Avoid excessive animations during study sessions.

Prioritise smooth performance on low-end devices.

## 16. Responsive design and accessibility

Develop the desktop and mobile experiences equally.

Desktop:

- Efficient navigation.
- Keyboard-first study sessions.
- Split-view vocabulary management when useful.
- Comfortable reading widths.
- Distraction-free practice mode.

Mobile:

- One-handed interaction.
- Comfortable flashcard dimensions.
- Accessible touch targets.
- Efficient word entry.
- No horizontal overflow.
- Appropriate handling of mobile keyboards.
- Reliable navigation between exercises.

Implement semantic HTML, accessible labels, visible focus states, appropriate contrast and screen-reader support.

Test at multiple viewport sizes.

## 17. Technical architecture

Recommended stack:

- Next.js with App Router.
- TypeScript in strict mode.
- Tailwind CSS or a well-structured custom styling system.
- Motion library where appropriate.
- IndexedDB for reliable local vocabulary storage.
- Optional Supabase authentication and cloud synchronisation.
- Vercel-compatible deployment.
- Progressive Web App support.

Choose stable, compatible dependencies after inspecting their documentation.

Build the application local-first so users can begin learning without creating an account.

Core learning features should function offline.

Authentication and cloud synchronisation must not become prerequisites for basic vocabulary learning.

If Supabase is implemented, configure appropriate database access policies and secure authentication.

Handle synchronisation conflicts carefully to prevent vocabulary or review history from being lost.

## 18. Data architecture

Design maintainable data models for:

- User preferences.
- Vocabulary items.
- Individual word senses.
- Collections.
- Collection memberships.
- Review scheduling.
- Review history.
- Practice sessions.
- Individual exercise attempts.
- Daily learning activity.

Every vocabulary entry should support a stable identifier, creation date and modification date.

Separate vocabulary content from review state.

Include database or local-storage schema migrations.

Provide reliable import, export and backup mechanisms.

User-generated vocabulary is valuable data and must never disappear because of a refresh, update or failed network request.

## 19. Security and reliability

Implement:

- Input validation.
- Safe rendering of user-generated content.
- Secure handling of API credentials.
- Proper authorisation for private user data.
- Rate limiting for paid external APIs where relevant.
- Graceful network failure recovery.
- Clear loading and error states.
- Data persistence verification.
- Reliable backup and export.

Avoid unnecessary external services.

Do not require paid API access to use essential application features.

Never store sensitive credentials in frontend source code.

## 20. Implementation roadmap

### Phase 1 — Functional core

Build:

- Application architecture.
- Navigation and design system.
- Local vocabulary storage.
- Quick Add.
- Vocabulary library.
- Collections.
- Flashcards.
- Spaced repetition.
- Basic progress tracking.

### Phase 2 — Learning intelligence

Implement:

- Reverse recall.
- Spelling challenge.
- Paraphrasing.
- Contextual completion.
- Word-family exercises.
- Personalised weaknesses.
- Mixed practice sessions.

### Phase 3 — Advanced capabilities

Implement:

- Optional automatic vocabulary enrichment.
- Optional cloud synchronisation.
- Advanced analytics.
- Import and export improvements.
- Pronunciation playback.
- PWA installation and offline support.

### Phase 4 — Professional refinement

Perform:

- Complete UX audit.
- Responsive design audit.
- Accessibility audit.
- Code quality review.
- Performance optimisation.
- Security review.
- Cross-browser testing.
- Animation refinement.

Complete each phase to a functional standard before introducing unnecessary complexity.

## 21. Testing requirements

Write and execute appropriate unit, integration and end-to-end tests.

Specifically verify:

- Adding and editing words.
- Duplicate detection.
- Vocabulary deletion.
- Collection management.
- Flashcard interactions.
- Review scheduling.
- Keyboard shortcuts.
- Practice answer validation.
- Progress calculations.
- Import and export.
- Refresh and restart persistence.
- Offline functionality.
- Theme switching.
- Mobile responsiveness.
- Error recovery.
- Cloud synchronisation, if implemented.

Test realistic user journeys rather than relying exclusively on isolated component tests.

Run type checking, linting, tests and a production build.

Fix discovered problems before declaring completion.

## 22. Final execution instructions

Take ownership of the project.

Make professional implementation decisions independently when requirements are sufficiently clear.

Do not stop after generating a homepage or static interface.

Do not create non-functional buttons, fake analytics, placeholder learning modes or misleading success messages.

Do not sacrifice functionality for visual aesthetics.

Do not describe unimplemented features as completed.

Provide a clear README containing:

- Setup instructions.
- Architecture overview.
- Supported features.
- Environment variables.
- Testing instructions.
- Deployment instructions.
- Known limitations.

At the end, provide a concise report explaining:

- What was implemented.
- What was tested.
- Remaining limitations.
- Technical decisions.
- Recommended next improvements.

The final product should feel like a professionally developed, premium vocabulary-learning application that a serious IELTS or SAT student would genuinely want to use every day.

**Build Lexora as a real product, not a prototype.**