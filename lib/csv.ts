import Papa from "papaparse";
import { RawRow, Student } from "./types";

const requiredColumns = ["Name", "Gender", "Grade", "Math", "Science", "English", "Total"];

export function parseCSVFile(file: File): Promise<RawRow[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<RawRow>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.trim().replace(/^\uFEFF/, ""),
      complete: (results) => {
        if (results.errors.length > 0) {
          reject(new Error(results.errors[0].message));
          return;
        }

        const headers = results.meta.fields ?? [];
        const missingColumns = requiredColumns.filter((column) => !headers.includes(column));
        if (missingColumns.length > 0) {
          reject(new Error(`Missing required columns: ${missingColumns.join(", ")}`));
          return;
        }

        resolve(results.data);
      },
      error: (error: Error) => reject(error),
    });
  });
}

export function exportShortlistToCSV(students: Student[], filename = "shortlist.csv"): void {
  const rows = students.map((s) => ({
    Name: s.name,
    Gender: s.gender,
    Grade: s.grade,
    Math: s.math,
    Science: s.science,
    English: s.english,
    Total: s.total,
    Status: s.status,
  }));

  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
