import { Student } from "@/lib/types";

interface ShortlistStatsProps {
  shortlist: Student[];
}

export default function ShortlistStats({ shortlist }: ShortlistStatsProps) {
  const count = shortlist.length;
  const totals = shortlist.map((s) => s.total);
  const average = count > 0 ? Math.round((totals.reduce((a, b) => a + b, 0) / count) * 100) / 100 : 0;
  const max = count > 0 ? Math.max(...totals) : 0;
  const min = count > 0 ? Math.min(...totals) : 0;

  return (
    <div className="summary-grid" style={{ marginBottom: "1.25rem" }}>
      <div className="summary-stat teal">
        <span className="value">{count}</span>
        <span className="label">Shortlisted</span>
      </div>
      <div className="summary-stat">
        <span className="value">{average}</span>
        <span className="label">Average total</span>
      </div>
      <div className="summary-stat">
        <span className="value">{max}</span>
        <span className="label">Highest total</span>
      </div>
      <div className="summary-stat">
        <span className="value">{min}</span>
        <span className="label">Lowest total</span>
      </div>
    </div>
  );
}
