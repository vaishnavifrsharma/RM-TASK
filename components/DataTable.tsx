import { Student } from "@/lib/types";

interface DataTableProps {
  students: Student[];
  onToggleStatus: (id: string) => void;
  onScoreChange: (id: string, subject: "math" | "science" | "english", value: number) => void;
}

export default function DataTable({ students, onToggleStatus, onScoreChange }: DataTableProps) {
  if (students.length === 0) {
    return <p className="empty-state">No data yet — upload a CSV to see the cleaned dataset here.</p>;
  }

  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Gender</th>
            <th className="numeric">Grade</th>
            <th className="numeric">Math</th>
            <th className="numeric">Science</th>
            <th className="numeric">English</th>
            <th className="numeric">Total</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {students.map((s) => (
            <tr key={s.id}>
              <td>{s.name}</td>
              <td>
                {s.gender === "Undefined" ? (
                  <span style={{ fontStyle: "italic", color: "var(--ink-muted)" }}>Undefined</span>
                ) : (
                  s.gender
                )}
              </td>
              <td className="numeric">{s.grade}</td>
              {(["math", "science", "english"] as const).map((subject) => (
                <td className="numeric" key={subject}>
                  <input
                    aria-label={`${subject} score for ${s.name}`}
                    className="score-input"
                    type="number"
                    min={0}
                    max={100}
                    step={0.01}
                    value={s[subject]}
                    onChange={(event) => onScoreChange(s.id, subject, event.currentTarget.valueAsNumber)}
                  />
                </td>
              ))}
              <td className="numeric">
                {s.total}
                {s.totalWasCorrected && <span className="badge corrected">corrected</span>}
                {s.hadImputedValue && <span className="badge imputed">imputed</span>}
              </td>
              <td>
                <button
                  className={`toggle ${s.status === "active" ? "active" : "debarred"}`}
                  onClick={() => onToggleStatus(s.id)}
                >
                  {s.status === "active" ? "Active" : "Debarred"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
