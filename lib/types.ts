export interface RawRow {
  Name?: string;
  Gender?: string;
  Grade?: string;
  Math?: string;
  Science?: string;
  English?: string;
  Total?: string;
  [key: string]: string | undefined;
}

export type Gender = "Male" | "Female" | "Undefined";

export type StudentStatus = "active" | "debarred";

export interface Student {
  id: string;
  name: string;
  gender: Gender;
  grade: number;
  math: number;
  science: number;
  english: number;
  total: number;

  originalTotal: number | null;
  totalWasCorrected: boolean;
  hadImputedValue: boolean;

  status: StudentStatus;
}

export interface CleaningReport {
  rowsInInput: number;
  rowsAfterCleaning: number;
  duplicatesRemoved: number;
  totalsCorrected: number;
  valuesImputed: number;
  invalidRowsDropped: number;
  undefinedGenderCount: number;
  genderAssumption: string;
}

export interface CleaningResult {
  students: Student[];
  report: CleaningReport;
}
