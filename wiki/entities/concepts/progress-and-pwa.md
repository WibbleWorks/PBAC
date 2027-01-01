# Progress and PWA

The course is offline-first and requires no account.

## Local progress

`main.js` stores the main progress blob in `localStorage` under `pbacCourseProgress`, including completed lessons, scores, confidence, learning path, notes, quiz attempts, and activity log. Other keys hold independent state: `pbacQuizAttempts` (cross-lesson attempt history used by missed-question review), `pbacLessonNotes` (per-lesson notes, no PII posture), `pbacTheme`, `pbacCourseLearningPath`, and `pbacCoursePlacementOffered` (first-run placement prompt). The header 💾 menu supports progress export to a JSON file, import from file, printing the current lesson, downloading a PNG certificate when all lessons are complete, and resetting progress.

## Optional cloud sync

`auth.js` and `auth-config.example.json` follow the GenAI course's Supabase pattern: if a real `auth-config.json` is present (gitignored), the course adds Google/GitHub/email sign-in and write-through sync of the progress object to Supabase; otherwise it runs localStorage-only. Export payloads include quiz attempts alongside progress so backups preserve analytics.

## Offline PWA

`manifest.webmanifest` plus `icon.svg` make the course installable. `sw.js` registers the service worker (from `main.js` on http/https) with cache name `pbac-course-v2`. It precaches the shell assets at install — root, `index.html`, `styles.css`, `versions.js`, `pbac-animations.js`, `quiz-system.js`, `course-data.js`, `practical-examples.js`, `main.js`, `auth.js`, `manifest.webmanifest`, and `icon.svg`. Fetch handling is network-first with cache fallback for same-origin GETs (so online learners get current content without clearing site data), falls back to cached `index.html` on navigate failures, leaves cross-origin requests (Supabase) alone, and deliberately lets `auth-config.json` go to the network. Because lessons and quizzes are inline JS (GR-5), caching these assets makes the whole course work offline after first load.

See [Course Structure](course-structure.md), [Assessment and Review](assessment-and-review.md), and [Validation Tooling](../tools/validation-tooling.md).

Last updated: 2027-01-01 | Sources: main.js, sw.js, manifest.webmanifest, auth.js, auth-config.example.json, docs/CONTENT_MODEL.md
