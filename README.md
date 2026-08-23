# Student Data Pipeline

A Next.js application that uploads a raw student CSV, cleans it
automatically, displays a live filterable shortlist with statistics,
supports a real-time Active/Debarred toggle, and exports the shortlist to
CSV.

Built for the CDIE Student Tech Team technical assessment (RM Portal).

**Live demo:** https://vercel.com/vaishnavi07sharma-2993s-projects/rm-task

**Demo video:** `<add link here>`

---

## Contents

- [Setup](#setup)
- [Features](#features)
- [Architecture](#architecture)
- [Data cleaning logic](#data-cleaning-logic)
- [Key decisions](#key-decisions)
- [Function reference](#function-reference)

Related docs: [FUNCTIONS.md](./FUNCTIONS.md) (line-by-line reasoning),
[PROJECT_GUIDE.md](./PROJECT_GUIDE.md) (file map + commit history).

---

## Setup

Requires Node.js 18+.

```bash
cd student-data-pipeline
npm install
npm run dev
```

Open `http://localhost:3000`. A sample CSV is included at `sample-data.csv`
for immediate testing.

Expected columns (header row required): `Name, Gender, Grade, Math, Science,
English, Total`.

Production build:

```bash
npm run build
npm start
```

The app is entirely client-side — no backend, no database, no environment
variables. Uploaded data never leaves the browser.

---

## Features

| Feature | Behavior |
|---|---|
| **Upload** | Click-to-upload CSV, cleaned on upload |
| **Cleaning summary** | Live counts: rows kept, duplicates removed, totals corrected, values imputed, invalid rows dropped, undefined-gender rows |
| **Cleaned dataset** | Displayed in its own visually distinct panel, with `corrected`/`imputed` badges |
| **Minimum-Total filter** | Slider + number input, drives the shortlist live |
| **Shortlist stats** | Count, average, max, min — recalculated on every change |
| **Active/Debarred toggle** | Solid green (Active) / solid red (Debarred). Debarred students are excluded from the shortlist immediately |
| **Export** | Downloads exactly the current filtered, active shortlist as CSV |

---

## Architecture

```
app/
  layout.tsx        Root layout
  page.tsx           All state; wires components together
  globals.css        Design tokens + styles
lib/
  types.ts           Shared types (RawRow, Student, CleaningReport)
  cleaning.ts         Pure cleaning pipeline, no UI dependency
  csv.ts              CSV parsing (upload) and export (shortlist)
components/
  UploadZone.tsx
  CleaningSummary.tsx
  DataTable.tsx        Cleaned dataset + Active/Debarred toggle
  FilterPanel.tsx
  ShortlistStats.tsx
  ShortlistTable.tsx
  ExportButton.tsx
sample-data.csv     Sample rows for testing
```

**Design principle:** `lib/cleaning.ts` has zero UI dependencies — pure
functions, testable in isolation. Every component is "dumb" (props in,
callbacks out); all real state lives in `app/page.tsx`, giving a single
source of truth for shortlist membership. That's what makes the filter and
toggle update instantly with no extra plumbing.

---

## Data cleaning logic

Runs in three passes inside `cleanDataset()` (`lib/cleaning.ts`):

**1. Normalize each field**

| Column | Handles | Rule |
|---|---|---|
| Name | Wrapping quotes, stray apostrophes, inconsistent case | Strip punctuation, Title Case |
| Gender | `M/m/Male/male`, `F/f/Female/female`, ambiguous `0`/`1` | Map to `Male`/`Female`; `0`/`1` → `Undefined` (see [Key decisions](#key-decisions)) |
| Grade | `"11"` vs `"Grade 11"` | Extract digits, validate 1–12 |
| Math/Science/English | Plain numbers vs `"NN marks"` | Extract numeric value, validate 0–100 |

**2. Impute and recalculate**
Rows with no usable name, gender, or grade are dropped
(`invalidRowsDropped`). Missing subject scores are imputed with the
dataset's own median for that subject (not zero) and flagged `imputed`.
`Total` is always recalculated as `Math + Science + English` and compared
against the original; mismatches are corrected and flagged `corrected`.

**3. Deduplicate**
A row is a duplicate only if normalized name, grade, **and all three
scores** match another row exactly — not name alone, since the dataset has
many distinct students sharing a first name.

---

## Key decisions

**Gender `0`/`1` values are `Undefined`, not guessed.**
The dataset has no way to determine whether `0` or `1` maps to Male or
Female. Rather than guessing (and silently mislabeling students with no way
to detect it), these rows are classified as an explicit third value,
`Undefined`, visible in both the cleaning summary and the dataset table. If
the true encoding is ever confirmed, it's a one-line change in
`normalizeGender()`.

**Duplicates are matched on the full record, not just name.**
Name-only matching would have deleted real, distinct students who share a
first name.

**`Total` uses its own parser, separate from subject scores.**
An earlier version reused the 0–100 subject-score parser for `Total`
(0–300 range), which incorrectly nulled out every total over 100. Fixed
with a dedicated `parseTotal()` function.

**Debarred exclusion is shown, not just implemented.**
The shortlist panel displays a live "X active · Y debarred (excluded
automatically)" line, and shortlist membership is computed by a single
`useMemo` filtering on status and minimum Total together — one code path,
not two that could drift out of sync.

---

## Function reference

Full reasoning in [FUNCTIONS.md](./FUNCTIONS.md).

| Function | File | Purpose |
|---|---|---|
| `normalizeName(raw)` | `lib/cleaning.ts` | Strip quotes/apostrophes, Title Case |
| `normalizeGender(raw)` | `lib/cleaning.ts` | Map to `Male`/`Female`/`Undefined` |
| `normalizeGrade(raw)` | `lib/cleaning.ts` | Extract digits, validate 1–12 |
| `parseScore(raw)` | `lib/cleaning.ts` | Extract number, validate 0–100 |
| `parseTotal(raw)` | `lib/cleaning.ts` | Extract number, validate 0–300 |
| `median(values)` | `lib/cleaning.ts` | Median for imputation |
| `buildDedupeKey(student)` | `lib/cleaning.ts` | Name+grade+scores key for dedup |
| `cleanDataset(rawRows)` | `lib/cleaning.ts` | Orchestrates all passes |
| `parseCSVFile(file)` | `lib/csv.ts` | Parse uploaded CSV |
| `exportShortlistToCSV(students)` | `lib/csv.ts` | Export shortlist to CSV |