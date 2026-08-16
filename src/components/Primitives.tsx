export function StatCard({
  label,
  value,
  sub,
  tone = "default",
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "default" | "amber" | "moss" | "danger";
}) {
  const toneClass = {
    default: "text-ink",
    amber: "text-amber",
    moss: "text-moss",
    danger: "text-danger",
  }[tone];

  return (
    <div className="panel px-4 py-3.5">
      <div className="label-eyebrow">{label}</div>
      <div className={`mt-1.5 text-2xl font-semibold font-mono ${toneClass}`}>{value}</div>
      {sub && <div className="text-[11px] text-inkMuted mt-1">{sub}</div>}
    </div>
  );
}
