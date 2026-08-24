# Student Data Pipeline & UI

## Overview

This project is a Next.js-based student data processing application that cleans, validates, filters, shortlists, and exports student records from raw CSV files.

The application enforces strict data quality rules on the expected columns: Name, Gender, Grade, Math, Science, English, and Total.

## Data Quality Rules

### Name Normalization
- Removes unnecessary spaces
- Strips surrounding quotation marks and stray apostrophes
- Normalizes capitalization to Title Case

### Gender Normalization
- Standardizes common representations such as M/male/Male to Male
- Standardizes F/female/Female to Female
- The raw dataset also contains ambiguous numeric codes ("0" and "1") with no way to determine which maps to which gender. These are categorized as "Undefined" rather than guessed, since guessing could silently mislabel real students with no way to detect it

### Grade Normalization
- Extracts numeric values from strings
- Example: "Grade 10" is converted to numeric 10
- Values outside a valid 1–12 range are treated as invalid

### Numeric Score Conversion
- Ensures Math, Science, English, and Total columns are strictly numeric
- Handles both plain numbers and "NN marks"-style strings
- Total is validated against a 0–300 range separately from individual subject scores (0–100), since Total is a sum of three subject scores

### Missing Value Handling
- Missing scores in Math, Science, or English are imputed using the median of that subject across the dataset, rather than treated as 0, so a single missing value doesn't unfairly crater a student's total
- Rows with no usable Name, Gender, or Grade are dropped entirely

### Exact Duplicate Removal
- A row is only treated as a duplicate if its normalized Name, Grade, and all three scores match another row exactly
- Similar or shared names alone are not treated as duplicates, since the dataset contains many distinct students who share a first name

### Total Validation & Recalculation
- Incorrect or missing Total values are overwritten using the formula:

```text
Total = Math + Science + English
```

## Shortlisting

The application features a live, dynamic shortlisting system. Users can adjust a minimum score threshold, and the shortlist updates instantly.

A student is included in the live shortlist only when they meet the following logic:

```text
Total >= Minimum Total Score
AND
Status = Active
```

Debarring a student removes them from the shortlist immediately, with no re-upload or refresh required.

The shortlist interface displays real-time statistics:

- Shortlisted: The count of students meeting the criteria
- Average Total: The mean score of the shortlisted group
- Highest / Lowest Total: The max and min scores in the shortlisted group

## Export

Users can export the current shortlist as a CSV at any time:

- The export contains exactly the students currently visible in the shortlist — filtered by the minimum Total **and** Active status only
- Debarred students and students below the current threshold are never included in the export

## Tech Stack

| Technology | Purpose |
| --- | --- |
| Next.js (App Router) | Application framework and UI |
| TypeScript | Type-safe application logic |
| React | Component state and interactivity |
| PapaParse | CSV parsing and export |

## Setup

Follow these commands to run the application locally:

### 1. Clone the repository

```bash
git clone https://github.com/vaishnavifrsharma/RM-TASK
```

### 2. Navigate to the project directory

```bash
cd student-data-pipeline
```

### 3. Install dependencies

```bash
npm install
```

### 4. Run the application

```bash
npm run dev
```

By default, Next.js will start a local server and host the application at http://localhost:3000.

### 5. Try it

Upload `sample-data.csv` (included in the repo) to see the full pipeline run immediately.

Expected CSV columns (header row required): `Name, Gender, Grade, Math, Science, English, Total`

### Production build (optional)

```bash
npm run build
npm start
```

No environment variables, database, or backend server are required — the app is entirely client-side, and uploaded data never leaves the browser.

## Project Structure

```text
student-data-pipeline/
├── app/
│   ├── page.tsx          # Main UI: upload, cleaned table, filter, shortlist, export
│   ├── layout.tsx        # Root layout
│   └── globals.css       # Styling
├── lib/
│   ├── cleaning.ts       # Data cleaning and validation pipeline
│   ├── csv.ts            # CSV upload parsing and shortlist export
│   └── types.ts          # Shared TypeScript types
├── components/           # UI components (upload, table, filter, toggle, export)
├── sample-data.csv       # Sample dataset for quick testing
├── package.json          # Project dependencies
├── README.md             # Project documentation
└── .gitignore            # Ignored files and directories
```

## Live Demo

Live Application: https://rm-task-nine.vercel.app/

## Video Demonstration

90-Second Demo:[https://drive.google.com/file/d/1ECSRxtYXmjIlYl4WeqOYpxXxDclDndPA/view?usp=sharing]


The video demonstration covers:

- CSV upload process
- Automated data cleaning steps
- Score total recalculation
- Applying the Minimum Total filter
- Toggling Active/Debarred status
- Live shortlist updates
- CSV shortlist export functionality

## GitHub

Repository: `https://github.com/vaishnavifrsharma/RM-TASK`