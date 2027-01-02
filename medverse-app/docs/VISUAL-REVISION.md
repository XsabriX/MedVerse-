# Visual explanation and rapid revision

The MCQ Arena uses the original answer key and source explanation without modifying either. Exact labelled option reasons can be extracted from the original explanation. These remain attributed to the source. Independently adjudicated corrections require a verified binding with a matching question fingerprint and a source URL.

## Current content coverage

An audit of the user-provided Surgery workbook retained 1,226 unique questions and their answer keys. Every entry has a source explanation and an extractable correct-answer rationale. Exact source rationale extraction covers every option in 1,186 entries. Missing option notes are shown as unavailable.

The initial catalogue contains six source-checked profiles and three freely licensed images. Conservative matching associates 33 questions with a clinical profile and 23 with a curated image. Named topic rules cover 265 questions. Another 945 use the original source answer as a transparent topic label, while 16 use an explicitly unmapped chapter/task group. Topic assignment is rule-based and does not establish independent clinical adjudication.

The catalogue is reusable across all seven subjects. Additional reviewed content can be added without changing the original bank or copying explanations into each question row. MRI, ECG, histology and other image modalities are supported by the viewer when verified assets are provided. They are not fabricated when absent.

## Behavior

- Incorrect tutor answers show the selected answer, source key and source explanation, with original option rationales where present.
- Quick, rapid, detailed and visual views keep the default concise. Comparisons use checked disease profiles and highlight the selected distinction.
- Images require attribution, license, source and verification. The viewer supports zoom, modal viewing, fullscreen and explanatory labels. Teaching sequences are clearly illustrative.
- Flashcards and explanation bookmarks reference question IDs. Fresh original questions on a related concept are preferred. Repeats are identified when fresh questions are unavailable. No generated examination questions are added.
- Incorrect concepts become due after 10 minutes. Successful reviews when due advance to 1, 3, 7, 14 and 30 days. A further error resets the concept to 10 minutes. An early correct answer does not skip the due interval.
- Categories are suggested from the task and can be corrected by the student. They describe study errors, not a diagnostic assessment of the student.
- Examination feedback remains hidden until submission. A submitted exam produces a sheet of incorrect concepts and original source explanations.

## Persistence and cost

The user-scoped local ledger survives reloads. Optional additive migration `004_revision_events.sql` enables account sync through an append-only table with row-level security. It does not change existing questions, accounts or attempt grants. Build with `--revision-sync` only after this migration has been applied and checked. Without it, the UI explicitly identifies device-local storage.

The cloud ledger stores references, concept labels, review events and category selections. It does not duplicate bank explanations, images or patient records. Reads are paginated. Writes contain only unsynced events and are idempotent. No paid AI calls or new recurring service is required.

## Sources checked on 1 January 2027

- Royal Children’s Hospital Melbourne guidelines for intussusception and pyloric stenosis.
- American College of Emergency Physicians Sonoguide for the target sign.
- WSES 2020 Jerusalem appendicitis guideline, DOI 10.1186/s13017-020-00306-3.
- NHS appendicitis and acute cholecystitis pages.
- NICE CG188 and NG158.
- RCEM induction guidance and MSD’s professional tension pneumothorax review.

Each profile links its source. The image catalogue links each Commons file page, named author, Creative Commons license and alteration statement. Source checking does not certify every source-bank answer as clinically correct.

## Verification commands

Run `node --test test/*.test.cjs` from the app directory. Run `node tools/audit-revision.cjs <private-normalized-bank.json>` for aggregate coverage. Original banks remain outside Git and the public build. An optional `MEDVERSE_TEST_BANK` environment variable enables a private original-bank fixture on the loopback demo server only.
