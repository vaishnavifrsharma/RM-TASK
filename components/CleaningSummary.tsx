import { CleaningReport } from "@/lib/types";

interface CleaningSummaryProps {
  report: CleaningReport;
}

export default function CleaningSummary({ report }: CleaningSummaryProps) {
  return (
    <div className="card">
      <h2>Cleaning summary</h2>
      <div className="summary-grid">
        <div className="summary-stat">
          <span className="value">{report.rowsInInput}</span>
          <span className="label">Rows in upload</span>
        </div>
        <div className="summary-stat teal">
          <span className="value">{report.rowsAfterCleaning}</span>
          <span className="label">Clean rows kept</span>
        </div>
        <div className="summary-stat clay">
          <span className="value">{report.duplicatesRemoved}</span>
          <span className="label">Duplicates removed</span>
        </div>
        <div className="summary-stat amber">
          <span className="value">{report.totalsCorrected}</span>
          <span className="label">Totals corrected</span>
        </div>
        <div className="summary-stat amber">
          <span className="value">{report.valuesImputed}</span>
          <span className="label">Values imputed</span>
        </div>
        <div className="summary-stat clay">
          <span className="value">{report.invalidRowsDropped}</span>
          <span className="label">Invalid rows dropped</span>
        </div>
        <div className="summary-stat">
          <span className="value">{report.undefinedGenderCount}</span>
          <span className="label">Gender undefined (0/1)</span>
        </div>
      </div>
      <p className="empty-state" style={{ marginTop: "1rem", marginBottom: 0 }}>
        Note on gender data: {report.genderAssumption}
      </p>
    </div>
  );
}
