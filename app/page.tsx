"use client";

import { useMemo, useState } from "react";
import { cleanDataset } from "@/lib/cleaning";
import { parseCSVFile } from "@/lib/csv";
import { CleaningReport, Student } from "@/lib/types";
import UploadZone from "@/components/UploadZone";
import CleaningSummary from "@/components/CleaningSummary";
import DataTable from "@/components/DataTable";
import FilterPanel from "@/components/FilterPanel";
import ShortlistStats from "@/components/ShortlistStats";
import ShortlistTable from "@/components/ShortlistTable";
import ExportButton from "@/components/ExportButton";

export default function Home() {
  const [fileName, setFileName] = useState<string | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [report, setReport] = useState<CleaningReport | null>(null);
  const [minTotal, setMinTotal] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  async function handleFileSelected(file: File) {
    try {
      const rawRows = await parseCSVFile(file);
      const result = cleanDataset(rawRows);
      setFileName(file.name);
      setStudents(result.students);
      setReport(result.report);
      setMinTotal(0);
      setError(null);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to read this CSV file.");
    }
  }

  function handleToggleStatus(id: string) {
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: s.status === "active" ? "debarred" : "active" } : s))
    );
  }

  function handleScoreChange(id: string, subject: "math" | "science" | "english", value: number) {
    if (!Number.isFinite(value)) return;

    const score = Math.round(Math.min(100, Math.max(0, value)) * 100) / 100;
    setStudents((prev) =>
      prev.map((student) => {
        if (student.id !== id) return student;

        const updatedStudent = { ...student, [subject]: score };
        const total = Math.round((updatedStudent.math + updatedStudent.science + updatedStudent.english) * 100) / 100;
        return {
          ...updatedStudent,
          total,
          totalWasCorrected: student.originalTotal === null || Math.abs(student.originalTotal - total) > 0.01,
        };
      })
    );
  }

  const shortlist = useMemo(
    () => students.filter((s) => s.status === "active" && s.total >= minTotal),
    [students, minTotal]
  );

  const maxPossibleTotal = useMemo(
    () => (students.length > 0 ? Math.max(...students.map((s) => s.total)) : 300),
    [students]
  );

  return (
    <main>
      <p className="eyebrow">RM Portal / Technical Assessment</p>
      <h1>Student Data Pipeline</h1>
      <p className="subtitle">
        Upload a raw student CSV to clean it, filter a live shortlist by minimum Total, toggle
        Active/Debarred status, and export the result.
      </p>

      <div className="card">
        <h2>1. Upload raw CSV</h2>
        <UploadZone onFileSelected={handleFileSelected} fileName={fileName} />
        {error && <p className="error-message" role="alert">{error}</p>}
      </div>

      {report && <CleaningSummary report={report} />}

      {students.length > 0 && (
        <>
          <div className="card dataset-card">
            <h2>2. Cleaned dataset ({students.length} students)</h2>
            <DataTable
              students={students}
              onToggleStatus={handleToggleStatus}
              onScoreChange={handleScoreChange}
            />
          </div>

          <div className="card">
            <h2>3. Live shortlist</h2>
            <FilterPanel minTotal={minTotal} onChange={setMinTotal} maxPossible={maxPossibleTotal} />
            <ShortlistStats shortlist={shortlist} />
            <ShortlistTable shortlist={shortlist} />
            <div style={{ marginTop: "1.25rem" }}>
              <ExportButton shortlist={shortlist} />
            </div>
          </div>
        </>
      )}
    </main>
  );
}
