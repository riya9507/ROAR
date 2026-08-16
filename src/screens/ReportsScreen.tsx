import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { exportCsv } from "../services/roar";
import { useRoarStore } from "../store/useRoarStore";

export default function ReportsScreen() {
  const { scan, reviewDecisions, sourcePath } = useRoarStore();

  const reviewData = useMemo(
    () => [
      { name: "Tiger", value: reviewDecisions.filter((item) => item.decision === "TIGER").length },
      { name: "No tiger", value: reviewDecisions.filter((item) => item.decision === "NO_TIGER").length },
    ],
    [reviewDecisions]
  );

  const exportReport = async () => {
    const rows = [
      ["metric", "value"],
      ["source_path", sourcePath],
      ["images", scan?.imageCount ?? 0],
      ["dataset_bytes", scan?.totalBytes ?? 0],
      ["reviewed_tiger", reviewData[0].value],
      ["reviewed_no_tiger", reviewData[1].value],
    ];
    await exportCsv(
      "roar-report-summary.csv",
      rows.map((row) => row.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(",")).join("\n")
    );
  };

  return (
    <div className="p-6 space-y-5 max-w-[1250px]">
      <div className="flex items-center justify-between">
        <div>
          <div className="label-eyebrow">Operational analytics</div>
          <h2 className="text-2xl font-semibold mt-1">Reports & Analytics</h2>
          <p className="text-[12px] text-inkMuted mt-1">Live source inventory and officer review statistics.</p>
        </div>
        <button
          onClick={exportReport}
          className="px-3 py-2 rounded border border-border text-[10.5px] hover:border-amber/50"
        >
          Download CSV
        </button>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="panel p-4"><div className="label-eyebrow">Images</div><div className="text-2xl font-mono mt-2">{scan?.imageCount.toLocaleString() ?? "—"}</div></div>
        <div className="panel p-4"><div className="label-eyebrow">Reviewed</div><div className="text-2xl font-mono mt-2">{reviewDecisions.length}</div></div>
        <div className="panel p-4"><div className="label-eyebrow">Tiger decisions</div><div className="text-2xl font-mono mt-2">{reviewData[0].value}</div></div>
        <div className="panel p-4"><div className="label-eyebrow">No-tiger decisions</div><div className="text-2xl font-mono mt-2">{reviewData[1].value}</div></div>
      </div>

      <div className="grid xl:grid-cols-2 gap-4">
        <div className="panel p-4">
          <div className="label-eyebrow">Review distribution</div>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={reviewData}>
                <CartesianGrid stroke="#25322A" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: "#8FA096", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: "#5C6B62", fontSize: 9 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: "#141C17", border: "1px solid #25322A", fontSize: 10 }} />
                <Bar dataKey="value" fill="#C97A3D" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel p-4">
          <div className="label-eyebrow">Current source</div>
          <div className="text-[11px] font-mono text-inkMuted mt-3 break-all">
            {sourcePath || "No source selected"}
          </div>
          <div className="mt-5 text-[10px] text-inkFaint">
            Report exports use the currently loaded source and saved officer decisions.
          </div>
        </div>
      </div>
    </div>
  );
}
