import type { OptimizeMode } from "@/domain/enchanting/types";

const goals = [
  ["least-total-levels", "Least total levels", "Spend fewer levels now."],
  ["preserve-future-work", "Preserve future work", "Keep the final penalty low."],
] as const;

export function OptimizationMode({
  value,
  onChange,
}: {
  value: OptimizeMode;
  onChange: (mode: OptimizeMode) => void;
}) {
  return (
    <fieldset className="optimization-mode">
      <legend>Optimize for</legend>
      {goals.map(([mode, label, hint]) => (
        <label key={mode}>
          <input type="radio" name="optimize-mode" checked={value === mode} onChange={() => onChange(mode)} />
          <span><strong>{label}</strong><small>{hint}</small></span>
        </label>
      ))}
    </fieldset>
  );
}
