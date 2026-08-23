import { Student } from "@/lib/types";

interface ShortlistTableProps {
  shortlist: Student[];
}

export default function ShortlistTable({ shortlist }: ShortlistTableProps) {
  if (shortlist.length === 0) {
    return <p className="empty-state">No students meet the current filter.</p>;
  }

  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Gender</th>
            <th className="numeric">Grade</th>
            <th className="numeric">Total</th>
          </tr>
        </thead>
        <tbody>
          {shortlist
            .slice()
            .sort((a, b) => b.total - a.total)
            .map((s) => (
              <tr key={s.id}>
                <td>{s.name}</td>
                <td>{s.gender}</td>
                <td className="numeric">{s.grade}</td>
                <td className="numeric">{s.total}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}
