"use client";

import { Student } from "@/lib/types";
import { exportShortlistToCSV } from "@/lib/csv";

interface ExportButtonProps {
  shortlist: Student[];
}

export default function ExportButton({ shortlist }: ExportButtonProps) {
  return (
    <button
      className="primary"
      disabled={shortlist.length === 0}
      onClick={() => exportShortlistToCSV(shortlist)}
    >
      Export shortlist ({shortlist.length}) as CSV
    </button>
  );
}
