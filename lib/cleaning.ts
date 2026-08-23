import { CleaningReport, CleaningResult, Gender, RawRow, Student } from "./types";

export function normalizeName(raw: string | undefined): string {
  if (!raw) return "";
  let value = raw.trim();

  if (value.startsWith('"') && value.endsWith('"')) {
    value = value.slice(1, -1).trim();
  }

  value = value.replace(/^'+|'+$/g, "").trim();
  value = value
    .toLowerCase()
    .split(/\s+/)
    .map((word) => (word.length > 0 ? word[0].toUpperCase() + word.slice(1) : word))
    .join(" ");

  return value;
}

export function normalizeGender(raw: string | undefined): Gender | null {
  if (raw === undefined || raw === null) return null;
  const value = raw.trim().toLowerCase();

  if (["m", "male"].includes(value)) return "Male";
  if (["f", "female"].includes(value)) return "Female";
  if (value === "0") return "Undefined";
  if (value === "1") return "Undefined"; 

  return null;
}

export function normalizeGrade(raw: string | undefined): number | null {
  if (!raw) return null;
  const digitsMatch = raw.match(/\d+/);
  if (!digitsMatch) return null;

  const grade = parseInt(digitsMatch[0], 10);
  if (Number.isNaN(grade) || grade < 1 || grade > 12) return null;

  return grade;
}

export function parseScore(raw: string | undefined): number | null {
  if (raw === undefined || raw === null || raw.trim() === "") return null;

  const numericMatch = raw.match(/-?\d+(\.\d+)?/);
  if (!numericMatch) return null;

  const score = parseFloat(numericMatch[0]);
  if (Number.isNaN(score) || score < 0 || score > 100) return null;

  return score;
}

export function parseTotal(raw: string | undefined): number | null {
  if (raw === undefined || raw === null || raw.trim() === "") return null;

  const numericMatch = raw.match(/-?\d+(\.\d+)?/);
  if (!numericMatch) return null;

  const total = parseFloat(numericMatch[0]);
  if (Number.isNaN(total) || total < 0 || total > 300) return null;

  return total;
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function buildDedupeKey(student: Pick<Student, "name" | "gender" | "grade" | "math" | "science" | "english">): string {
  return [student.name.toLowerCase(), student.gender, student.grade, student.math, student.science, student.english].join("|");
}

let idCounter = 0;
function nextId(): string {
  idCounter += 1;
  return `student-${idCounter}-${Date.now()}`;
}

export function cleanDataset(rawRows: RawRow[]): CleaningResult {
  const rowsInInput = rawRows.length;
  let invalidRowsDropped = 0;

  type PartialStudent = {
    name: string;
    gender: Gender | null;
    grade: number | null;
    math: number | null;
    science: number | null;
    english: number | null;
    originalTotal: number | null;
  };

  const partials: PartialStudent[] = rawRows.map((row) => ({
    name: normalizeName(row.Name),
    gender: normalizeGender(row.Gender),
    grade: normalizeGrade(row.Grade),
    math: parseScore(row.Math),
    science: parseScore(row.Science),
    english: parseScore(row.English),
    originalTotal: parseTotal(row.Total),
  }));

  const usable = partials.filter((p) => {
    const hasScore = p.math !== null || p.science !== null || p.english !== null;
    const isUsable = p.name !== "" && p.gender !== null && p.grade !== null && hasScore;
    if (!isUsable) invalidRowsDropped += 1;
    return isUsable;
  });

  const mathMedian = median(usable.map((p) => p.math).filter((v): v is number => v !== null));
  const scienceMedian = median(usable.map((p) => p.science).filter((v): v is number => v !== null));
  const englishMedian = median(usable.map((p) => p.english).filter((v): v is number => v !== null));

  let valuesImputed = 0;
  let totalsCorrected = 0;

  const students: Student[] = usable.map((p) => {
    let hadImputedValue = false;

    const math = p.math ?? (() => {
      hadImputedValue = true;
      valuesImputed += 1;
      return mathMedian;
    })();
    const science = p.science ?? (() => {
      hadImputedValue = true;
      valuesImputed += 1;
      return scienceMedian;
    })();
    const english = p.english ?? (() => {
      hadImputedValue = true;
      valuesImputed += 1;
      return englishMedian;
    })();

    const recalculatedTotal = Math.round((math + science + english) * 100) / 100;
    const totalWasCorrected = p.originalTotal === null || Math.abs(p.originalTotal - recalculatedTotal) > 0.01;
    if (totalWasCorrected) totalsCorrected += 1;

    return {
      id: nextId(),
      name: p.name,
      gender: p.gender as Gender,
      grade: p.grade as number,
      math,
      science,
      english,
      total: recalculatedTotal,
      originalTotal: p.originalTotal,
      totalWasCorrected,
      hadImputedValue,
      status: "active",
    };
  });

  const seen = new Set<string>();
  const deduped: Student[] = [];
  let duplicatesRemoved = 0;

  for (const student of students) {
    const key = buildDedupeKey(student);
    if (seen.has(key)) {
      duplicatesRemoved += 1;
      continue;
    }
    seen.add(key);
    deduped.push(student);
  }

  const report: CleaningReport = {
    rowsInInput,
    rowsAfterCleaning: deduped.length,
    duplicatesRemoved,
    totalsCorrected,
    valuesImputed,
    invalidRowsDropped,
    undefinedGenderCount: deduped.filter((student) => student.gender === "Undefined").length,
    genderAssumption: "0 and 1 were preserved as Undefined because the source does not define their meaning.",
  };

  return { students: deduped, report };
}
