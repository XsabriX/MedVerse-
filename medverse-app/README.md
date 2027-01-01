# MedVerse Study Workspace

MedVerse is a responsive medical study workspace with a connected MCQ Arena and development previews for anatomy and clinical study tools. The allowlisted MCQ core is deployed at https://medverse-60o.pages.dev/.

## Run locally

Install Node.js 20.19 or newer. No package installation is required.

~~~sh
node tools/fetch-anatomy.cjs
node --test test/core.test.cjs test/import.test.cjs test/build.test.cjs test/anatomy.test.cjs test/clinical.test.cjs test/hospital.test.cjs test/workspaces.test.cjs test/treatment.test.cjs test/activity.test.cjs test/auth.test.cjs
node server.cjs --demo
~~~

Open [the isolated demo](http://127.0.0.1:4173/demo). It uses fictional test questions and a browser-local mock account. It never connects to Supabase.

For a connected local session, set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in the environment and run `node server.cjs --connect`. Only a publishable or legacy anon key is accepted. Keep service-role keys and database passwords out of the client and repository.

## Build

~~~sh
node tools/fetch-anatomy.cjs
node tools/build.cjs
~~~

The default output in `dist` is disconnected. For a connected build, supply the two environment variables and run `node tools/build.cjs --connect`. The output is a static Cloudflare Pages-compatible directory. The build does not publish anything.

The asset downloader verifies the pinned source hashes and retrieves only missing anatomy assets. A fresh download needs network access to raw.githubusercontent.com. Anatomy attribution is in `assets/anatomy/ATTRIBUTION.md`. Three.js licensing is in `vendor/three/LICENSE.txt`.

## Question imports

~~~sh
node tools/import-bank.cjs path/to/bank.csv path/to/new-prefix
~~~

The command writes `new-prefix.staging.json` and `new-prefix.report.json`. CSV, JSON and the first XLSX worksheet are supported. Provide a stem, options and a zero-based answer index. Valid records are retained and potential duplicates are reported for review. Invalid rows are reported separately. The tool does not write to Supabase or approve questions. Keep original question banks and staging files outside the public repository.

## What is ready

The MCQ workspace supports chapter practice, tutor and self-study exam modes, bookmarks, saved sessions, mistake review, spaced review and performance summaries. The anatomy explorer supports rotation, zoom, structure search, layers and camera focus. The reference covers adult male anatomy with variable detail.

Anatomy and all clinical, practical, library, collaboration and administration previews are available only in the isolated demo. The release build locks these workspaces and excludes their modules. See [the roadmap](docs/ROADMAP.md), [test report](docs/TEST-REPORT.md) and [checkpoint](docs/DEVELOPMENT-CHECKPOINT.md).

## Security and deployment

The connected app relies on Supabase Auth and row-level security. Verify policies in a staging project before deployment. The browser receives answer keys for self-study, so exam mode cannot provide secure proctoring. Do not upload private backups, credentials or question-bank exports to GitHub. Review content rights and clinical accuracy before publishing new materials.

The production release uses the existing Supabase project. Independent real sign-in, confirmation and recovery checks remain pending. See the [checkpoint](docs/DEVELOPMENT-CHECKPOINT.md) for the rollback deployment and [architecture](docs/ARCHITECTURE.md) for release boundaries.

The draft SQL migrations in `migrations/` must be reviewed and tested in staging in numeric order. They do not run during a build. Their new features default to disabled. See [migration notes](docs/MIGRATIONS.md).
