# Assessment and Review

## Quiz system

`quiz-system.js` samples `sampleSize: 5` questions from each lesson's bank (8–11 questions, 267 total), shuffles question and option order per attempt, and requires `passingScore: 60`. Supported types are `multiple-choice`, `multi-select` (toggle checkboxes, all-or-nothing scoring), and `ordering` (reorder with keyboard-accessible controls, exact-order scoring; an untouched ordering answer stays `null` and scores as a miss even if the shuffled display happened to match). Every question carries an explanation shown in end-of-quiz Review mode, which renders every type with the learner's pick and the correct answer.

Attempts are recorded with per-question outcomes in `localStorage` under `pbacQuizAttempts` (capped at the last 200 attempts) for difficulty calibration and review. The sidebar "Review missed questions" action builds a cross-lesson queue (`_missedQueue`, up to 15 items) from those attempt records and re-quizzes them via `showMissedReview()`. The README refers to this as a spaced-repetition missed-question queue; the implementation is a missed-answer queue derived from attempt history.

## Learner aids and completion

Beyond quizzes, the shell provides a searchable glossary modal, per-lesson notes (`pbacLessonNotes`), cross-lesson search with concept jump, a builder/researcher/leader learning path and first-run placement test (`pbacCoursePlacementOffered`, `pbacCourseLearningPath`), light/dark theme persisted under `pbacTheme`, keyboard shortcuts, and a print stylesheet. A client-side canvas certificate (`main.js` `generateCertificate`) unlocks at 100% lesson completion and downloads `pbac-certificate.png`. Progress and missed-question state travel through export/import and optional Supabase sync; see [Progress and PWA](progress-and-pwa.md).

## Capstones

Two capstones (Secure an API Estate; Govern the Data Plane) include analytic five-row rubrics and milestone-based 480-minute estimates; they are authored as lessons 31–32 with quiz banks and concept tags like any other lesson.

See [Content Model](content-model.md), [Course Structure](course-structure.md), and [Validation Tooling](../tools/validation-tooling.md).

Last updated: 2027-01-01 | Sources: quiz-system.js, main.js, README.md, docs/CONTENT_MODEL.md, docs/CONCEPTS.md
