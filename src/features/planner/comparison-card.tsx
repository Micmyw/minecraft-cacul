import { AlertIcon, GemIcon } from "@/components/icons";

function formatLevels(count: number) {
  return count === 1 ? "1 level" : `${count} levels`;
}

export function ComparisonCard({
  optimized,
  baseline,
  levelsSaved,
  preserveMode,
}: {
  optimized: number;
  baseline: number | null;
  levelsSaved: number | null;
  preserveMode: boolean;
}) {
  if (baseline === null) {
    return (
      <div className="comparison-card warning-card">
        <p><AlertIcon size={18} />The sequential order reaches Too Expensive.</p>
      </div>
    );
  }
  let summary = "Both orders cost the same.";
  if (levelsSaved === null) {
    summary = "These orders give different enchantments.";
  } else if (levelsSaved > 0) {
    summary = `You save ${formatLevels(levelsSaved)}.`;
  } else if (levelsSaved < 0) {
    const extra = levelsSaved === -1 ? "1 more level" : `${-levelsSaved} more levels`;
    summary = preserveMode
      ? `Uses ${extra} to preserve future work.`
      : `Uses ${extra} than the sequential order.`;
  }
  const Icon = levelsSaved === null ? AlertIcon : GemIcon;
  return (
    <div className="comparison-card">
      <Icon className="comparison-icon" size={25} />
      <dl>
        <div><dt>Optimized plan</dt><dd>{formatLevels(optimized)}</dd></div>
        <div><dt>Sequential order</dt><dd>{formatLevels(baseline)}</dd></div>
      </dl>
      <p>{summary}</p>
    </div>
  );
}
