interface FilterPanelProps {
  minTotal: number;
  onChange: (value: number) => void;
  maxPossible: number;
}

export default function FilterPanel({ minTotal, onChange, maxPossible }: FilterPanelProps) {
  return (
    <div className="filter-row">
      <label htmlFor="min-total">Minimum Total</label>
      <input
        id="min-total-range"
        type="range"
        min={0}
        max={maxPossible}
        value={minTotal}
        onChange={(e) => onChange(Math.min(maxPossible, Math.max(0, Number(e.target.value))))}
      />
      <input
        id="min-total"
        type="number"
        min={0}
        max={maxPossible}
        value={minTotal}
        onChange={(e) => onChange(Math.min(maxPossible, Math.max(0, Number(e.target.value))))}
      />
    </div>
  );
}
