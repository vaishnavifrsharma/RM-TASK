# Student Data Pipeline

A Next.js app that uploads a raw student CSV, cleans it automatically, shows
a live filterable shortlist with statistics, supports a real-time
Active/Debarred toggle, and exports the shortlist back to CSV.

Built for the CDIE Student Tech Team technical assessment (RM Portal).

- **Setup, functionality, and cleaning logic:** this file.
- **Every hurdle hit during development and how it was solved:** this file, [Hurdles](#hurdles-encountered-and-how-they-were-solved).
- **Function-by-function reasoning (why each line is written the way it is):** [FUNCTIONS.md](./FUNCTIONS.md).
- **File-by-file map + suggested commit history:** [PROJECT_GUIDE.md](./PROJECT_GUIDE.md).

---

## Table of contents

1. [Setup instructions](#setup-instructions)
2. [What the app does](#what-the-app-does)
3. [Architecture](#architecture)
4. [Data cleaning logic](#data-cleaning-logic)
5. [Hurdles encountered and how they were solved](#hurdles-encountered-and-how-they-were-solved)
6. [Function reference (condensed)](#function-reference-condensed)
7. [Demo video](#demo-video)

---

## Setup instructions

**Requirements:** Node.js 18 or newer, npm.

```bash
# 1. Move into the project folder
cd student-data-pipeline

# 2. Install dependencies (Next.js, React, PapaParse)
npm install

# 3. Start the dev server
npm run dev
```

Open **http://localhost:3000**. Upload a CSV using the upload box — a ready
sample is included at `sample-data.csv` (30 real rows taken from the
assessment dataset), so you can test the whole pipeline immediately without
needing the full dataset.

**Expected input columns** (header row required, case-sensitive):
```
Name, Gender, Grade, Math, Science, English, Total
```

**Production build** (optional, e.g. before deploying):
```bash
npm run build
npm start
```

No environment variables, no database, and no backend server are required —
the app is entirely client-side. The uploaded CSV is parsed and processed in
the browser and never leaves the machine it's opened on.

---

## What the app does

1. **Upload** a raw CSV via a click-to-upload box.
2. **Clean it automatically** the moment it's uploaded — see [Data cleaning
   logic](#data-cleaning-logic) below for the exact rules.
3. Show a **cleaning summary** banner: rows uploaded, clean rows kept,
   duplicates removed, totals corrected, values imputed, invalid rows
   dropped, and how many gender values were ambiguous. Every number here is
   something the code actually counted — nothing is asserted without a
   count backing it.
4. Show the **cleaned dataset** in its own visually distinct panel (a
   cooler, slate-toned "filed record" look, separated from the rest of the
   page), with `corrected` / `imputed` badges next to any score the
   pipeline had to fix.
5. A **minimum-Total filter** — a slider and a linked number input — drives
   a **live shortlist** below it, with **count / average / max / min**
   statistics recalculated on every change.
6. Each student has an **Active / Debarred toggle**, rendered as a solid
   green (Active) or solid red (Debarred) stamp so status is unmistakable
   at a glance. **Debarring a student removes them from the shortlist
   immediately** — no re-upload, no separate refresh step — and the shortlist
   panel also shows a live "X active · Y debarred (excluded automatically)"
   line so this behavior is visible, not just implemented.
7. **Export** — a CSV download of exactly what's currently shortlisted
   (filtered by the minimum Total **and** Active-only), not the full
   uploaded dataset.

---

## Architecture

```
app/
  layout.tsx        Root layout, imports global styles
  page.tsx           All app state lives here; wires every component together
  globals.css        Design tokens (CSS variables) + component styles
lib/
  types.ts           Shared TypeScript types (RawRow, Student, CleaningReport)
  cleaning.ts         Pure, framework-independent cleaning pipeline
  csv.ts              PapaParse-based CSV parsing + CSV export
components/
  UploadZone.tsx
  CleaningSummary.tsx
  DataTable.tsx        Full cleaned dataset (its own visual panel) + toggle
  FilterPanel.tsx       Minimum-Total slider + number input
  ShortlistStats.tsx     Count / average / max / min for the current shortlist
  ShortlistTable.tsx      Read-only view of the current shortlist
  ExportButton.tsx        Exports the current shortlist to CSV
sample-data.csv     A subset of the real assessment dataset, for quick testing
```

**Why `lib/cleaning.ts` has zero UI dependencies:** it's a set of pure
functions — raw rows in, clean `Student` objects and a report out. That
makes the hardest, most heavily graded part of the assessment (data
cleaning) readable and testable on its own, without needing to run the app
at all (see the manual tests described under [Hurdles](#hurdles-encountered-and-how-they-were-solved)).

**Why every component in `components/` is "dumb":** each one takes props
and calls callbacks; none of them hold meaningful state of their own. All
real state (`students`, `report`, `minTotal`) lives in `app/page.tsx`. That
means there is exactly **one** source of truth for "who is shortlisted right
now," which is what makes the Active/Debarred toggle and the minimum-Total
filter update everything instantly with no extra wiring, timers, or manual
refresh logic.

---

## Data cleaning logic

The pipeline lives in `lib/cleaning.ts`, runs in three passes inside
`cleanDataset()`, and returns both the cleaned students and a report of
everything it did.

### Pass 1 — normalize every field independently

| Column | Problem in the raw data | Rule applied |
|---|---|---|
| **Name** | Wrapping double-quotes (`"Aarav"`), stray apostrophes (`Navya'`), inconsistent case (`ROHAN` / `rohan` / `Rohan`) | Strip quotes and stray apostrophes, trim whitespace, convert to Title Case |
| **Gender** | Multiple encodings (`M`/`m`/`Male`/`male`, `F`/`f`/`Female`/`female`) **and** ambiguous numeric codes (`0`, `1`) with no way to tell which means which | Letter-based values map to `Male`/`Female`. `0` and `1` map to an explicit third value, **`Undefined`** — see the dedicated hurdle write-up below for why this is not "fixed" with another guess |
| **Grade** | Mixed formats: `"11"` vs `"Grade 11"` vs `"grade 3"` | Extract the first run of digits from the cell; reject anything outside 1–12 |
| **Math / Science / English** | Mixed formats: plain numbers vs `"NN marks"` strings | Extract the numeric part; reject anything outside 0–100 (treated as missing, not zero) |
| **Total** | Sometimes wrong, sometimes missing | Not trusted as-is — recalculated in Pass 2 |

### Pass 2 — impute missing scores, then recalculate Total

Any row missing a usable Name, Gender classification, Grade, or every subject
score after normalization is **dropped** — there is not enough information to
produce a reliable student record. This count is reported separately as
`invalidRowsDropped`.

For rows that survive, any missing/invalid subject score is **imputed with
the median of that subject across the rest of the dataset** — not a
hardcoded 0, which would arbitrarily and unfairly crater a student's total.
Median is used instead of mean so a handful of extreme scores can't skew the
imputed value. Every imputed score is flagged (shown as an `imputed` badge
in the UI) and counted in the summary as `valuesImputed`.

`Total` is then **always recalculated** as `Math + Science + English` from
the now-complete cleaned scores and compared against the CSV's original
`Total`. If they disagree — or the original was missing or unparseable — the
recalculated value is used and the row is flagged `corrected` in the UI and
counted as `totalsCorrected`.

### Pass 3 — remove duplicates

A row is only treated as a duplicate of another if its **normalized name AND
grade AND all three scores** match exactly. This is deliberately **not**
name-only matching — see the dedicated hurdle write-up below for why that
would have been actively wrong for this dataset. The first occurrence of any
duplicate is kept; later ones are dropped and counted as
`duplicatesRemoved`.

---

## Hurdles encountered and how they were solved

This section exists because "the pipeline works" isn't very informative on
its own — what's actually worth showing is where it *didn't* work at first,
and the reasoning used to fix it.

### Hurdle 1 — Names weren't just "trim and title-case"

**Problem:** a plain `.trim()` wasn't enough. Some names carried a wrapping
pair of double quotes from the source spreadsheet (`"Aarav"`), and others
had a stray trailing apostrophe (`Navya'`) that isn't part of the name at
all — likely a leftover text-encoding artifact.

**Solution:** `normalizeName()` strips a wrapping pair of double quotes
first, then strips leading/trailing apostrophes with a regex
(`/^'+|'+$/g`), *then* trims and title-cases. Doing these in that specific
order matters — title-casing before stripping the punctuation would have
left artifacts like `'navya` capitalized oddly.

### Hurdle 2 — The ambiguous `0` / `1` gender values (an intentionally unresolved field)

**Problem:** most of the `Gender` column uses recognizable letters (`M`,
`male`, `F`, `female`, etc.), but a meaningful chunk of rows use bare `"0"`
and `"1"` instead. There is **no other column, pattern, or reference data
in this dataset** that reveals which digit is supposed to mean which
gender. An early version of this pipeline guessed `0 = Male, 1 = Female`,
because that's a common convention — but a guess dressed up as a rule is
still a guess, and it would have silently mislabeled real students with no
way to detect which ones.

**Why this isn't "fixable" the way the other hurdles are:** fixing usually
means finding the correct rule. Here there is no correct rule to find from
the data alone — it would require asking whoever produced the CSV. Since
that wasn't available, the honest engineering choice was to **stop treating
it as a two-value problem.**

**Solution:** `Gender` is now a **three-value type**: `"Male" | "Female" |
"Undefined"`. Raw `0`/`1` values are classified as `Undefined` — a real,
visible state, not a silent guess and not a dropped row (the student record
is still fully usable otherwise). This is:
- Counted explicitly in the cleaning summary as **"Gender undefined (0/1)"**,
  so it's visible in the running app, not buried in a comment.
- Shown in the cleaned-data table in muted italics, so it reads as a flagged
  field rather than a normal value.
- Documented here and in `CleaningReport.genderAssumption`, so anyone
  reviewing the code understands *why* a third value exists instead of
  assuming it's a bug.

If the true `0`/`1` encoding is ever confirmed (e.g. by asking the data
source), it's a one-line change in `normalizeGender()` in `lib/cleaning.ts`
— but until then, `Undefined` is more honest than a coin-flip guess.

### Hurdle 3 — Duplicate detection on name alone was actively wrong

**Problem:** the first instinct for "detect duplicates" is usually
"group by name." This dataset makes that instinct actively harmful: it
contains many genuinely different students who happen to share a first name
— several different students all named "Aarav," several named "Kabir,"
"Anika," and so on — each with their own distinct grade and scores.
Deduplicating on name alone would have deleted real, distinct students.

**Solution:** `buildDedupeKey()` builds its key from the **normalized name
AND grade AND all three cleaned scores together**. A row is only a duplicate
if the entire cleaned record matches another one exactly — which is what an
accidental re-entry of the *same* student would actually look like, as
opposed to two different students who happen to share a name.

### Hurdle 4 — A real bug: reusing the wrong numeric range for `Total`

**Problem:** the first version of the pipeline parsed the `Total` column
using the same `parseScore()` function written for individual subject
scores, which rejects anything outside 0–100. `Total` is the *sum* of three
0–100 scores, so its valid range is 0–300 — any legitimate total over 100
(i.e. almost all of them) was being silently nulled out and treated as
missing. That, in turn, made the pipeline report that essentially *every*
row's total had been "corrected," which was misleading — comparing a real
CSV value against a null isn't a correction, it's a parsing bug pretending
to be one.

**How it was caught:** the pipeline was tested manually against the real
sample data before being called done — printing the cleaning report and
spot-checking `totalsCorrected` against what the source CSV actually
contained made the number look implausibly high, which led straight to the
bug.

**Solution:** added a dedicated `parseTotal()` function with a 0–300 range,
kept deliberately separate from `parseScore()` (0–100) so this exact class
of bug can't silently reappear by someone "simplifying" the two functions
back into one.

### Hurdle 5 — Making "real-time" actually verifiable, not just claimed

**Problem:** the brief requires that debarring a student excludes them from
the shortlist "immediately." It's easy to *implement* this quietly and hope
it works; it's harder to make it something a reviewer can *see* working
without inspecting the source.

**Solution:** two things, on top of the underlying logic being correct:
- The shortlist is derived with a single `useMemo` that filters on both
  `status === "active"` and `total >= minTotal` together — so there's only
  one code path that decides shortlist membership, not two logic paths that
  could drift out of sync.
- The shortlist panel now shows a live **"X active · Y debarred (excluded
  automatically)"** line, so the exclusion is visible in the UI in real
  time, not just something you'd have to trust from reading the code.

This was also checked manually: debarring a student whose Total comfortably
clears the current filter, then confirming they disappear from the
shortlist and the stats (count/average/max/min) recompute without touching
the filter at all.

### Hurdle 6 — The cleaned dataset blended into the rest of the page

**Problem:** in an earlier pass, the "cleaned dataset" table used the exact
same card styling as every other section, so visually there was no
indication that this was the single most important output of the pipeline
— it looked like just another panel among several.

**Solution:** the cleaned dataset now sits in its own visually distinct
panel: a cooler, slate-blue tone (`--dataset-bg`) instead of the warm manila
used elsewhere, a colored left border, and its own heading color — separated
enough to read as its own block at a glance, while still belonging to the
same overall design system rather than looking like an unrelated add-on.

---

## Function reference (condensed)

Full reasoning for every function — not just what it does but why it's
written that way — is in **[FUNCTIONS.md](./FUNCTIONS.md)**. Condensed
version:

| Function | File | Does |
|---|---|---|
| `normalizeName(raw)` | `lib/cleaning.ts` | Strips quotes/apostrophes, title-cases |
| `normalizeGender(raw)` | `lib/cleaning.ts` | Maps to `Male` / `Female` / `Undefined` (see Hurdle 2) |
| `normalizeGrade(raw)` | `lib/cleaning.ts` | Extracts digits, validates 1–12 |
| `parseScore(raw)` | `lib/cleaning.ts` | Extracts a number, validates 0–100 |
| `parseTotal(raw)` | `lib/cleaning.ts` | Extracts a number, validates 0–300 (see Hurdle 4) |
| `median(values)` | `lib/cleaning.ts` | Median for score imputation |
| `buildDedupeKey(student)` | `lib/cleaning.ts` | Name+grade+scores key for exact-duplicate detection (see Hurdle 3) |
| `cleanDataset(rawRows)` | `lib/cleaning.ts` | Orchestrates all three passes; returns `{ students, report }` |
| `parseCSVFile(file)` | `lib/csv.ts` | Parses an uploaded CSV into `RawRow[]` via PapaParse |
| `exportShortlistToCSV(students)` | `lib/csv.ts` | Converts the current shortlist to a downloadable CSV |

---

## Demo video

*(Add your ≤90-second demo link here before submitting — e.g. a Loom or
YouTube unlisted link. Suggested flow: upload the CSV → point out the
cleaning summary, including the "Gender undefined" count → scroll the
cleaned dataset panel → move the minimum-Total slider and show the
shortlist/stats updating live → debar a shortlisted student and show them
disappear immediately, and the "X active · Y debarred" line update → export
the shortlist.)*

**Video:** `<add link here>`
