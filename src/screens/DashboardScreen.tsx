import { useEffect, useMemo, useState } from "react";
import {
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { StatCard } from "../components/Primitives";
import { getTelemetry } from "../services/roar";
import { useRoarStore } from "../store/useRoarStore";
import { TelemetrySample } from "../types";

export default function DashboardScreen() {
  const { scan, reviewDecisions, pushTelemetry, telemetry, sourcePath } = useRoarStore();
  const [latest, setLatest] = useState<TelemetrySample | null>(telemetry.at(-1) ?? null);

  useEffect(() => {
    let active = true;
    const pull = async () => {
      const t = await getTelemetry();
      if (!active || !t.available) return;
      pushTelemetry(t);
      setLatest(t);
    };
    void pull();
    let timer: number | undefined;
    const schedule = () => {
      timer = window.setTimeout(async () => {
        await pull();
        if (active) schedule();
      }, 2000);
    };
    schedule();
    return () => {
      active = false;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [pushTelemetry]);

  const fileTypeData = useMemo(
    () =>
      Object.entries(scan?.extensionCounts ?? {}).map(([name, value]) => ({ name, value })),
    [scan]
  );

  const tigerDecisions = reviewDecisions.filter((item) => item.decision === "TIGER").length;
  const noTigerDecisions = reviewDecisions.filter((item) => item.decision === "NO_TIGER").length;

  return (
    <div className="p-6 space-y-5 max-w-[1400px]">
      <div className="flex items-start justify-between gap-5">
        <div>
          <div className="label-eyebrow">Pench Tiger Reserve</div>
          <h2 className="text-2xl font-semibold mt-1">R.O.A.R. dashboard</h2>
          <p className="text-[12px] text-inkMuted mt-1">
            Camera-trap intake, review, map and workstation health in one view.
          </p>
        </div>
        <div className="panel px-3 py-2 text-[10px] text-inkMuted max-w-[420px] truncate">
          {sourcePath || "Select a source folder to begin"}
        </div>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3">
        <StatCard label="Images" value={scan ? scan.imageCount.toLocaleString() : "—"} sub="Current source" />
        <StatCard label="Dataset size" value={scan ? `${(scan.totalBytes / 1024 ** 3).toFixed(1)} GB` : "—"} sub="Selected source" />
        <StatCard label="Reviewed as tiger" value={String(tigerDecisions)} tone="moss" />
        <StatCard label="Reviewed as no tiger" value={String(noTigerDecisions)} />
        <StatCard label="RAM used" value={latest ? `${latest.ramUsedPct.toFixed(1)}%` : "—"} tone="amber" />
      </div>

      <div className="grid xl:grid-cols-[1.15fr_0.85fr] gap-4">
        <div className="panel p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="label-eyebrow">Workstation load</div>
              <div className="text-[13px] font-semibold mt-1">CPU and RAM over time</div>
            </div>
            {latest && (
              <div className="text-right text-[9.5px] text-inkFaint">
                <div>CPU {latest.systemCpuPct.toFixed(1)}%</div>
                <div>Process {latest.processCpuPct.toFixed(1)}%</div>
              </div>
            )}
          </div>

          <div className="h-60 mt-4">
            {telemetry.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={telemetry.map((item) => ({
                  time: new Date(item.timestamp).toLocaleTimeString([], { minute: "2-digit", second: "2-digit" }),
                  CPU: item.systemCpuPct,
                  RAM: item.ramUsedPct,
                }))}>
                  <XAxis dataKey="time" hide />
                  <YAxis domain={[0, 100]} tick={{ fill: "#5C6B62", fontSize: 9 }} />
                  <Tooltip
                    contentStyle={{ background: "#141C17", border: "1px solid #25322A", fontSize: 10 }}
                  />
                  <Line type="monotone" dataKey="CPU" stroke="#C97A3D" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="RAM" stroke="#4C7A93" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-[11px] text-inkFaint">
                Collecting device metrics
              </div>
            )}
          </div>
        </div>

        <div className="panel p-4">
          <div className="label-eyebrow">Dataset composition</div>
          <div className="h-60 mt-4">
            {fileTypeData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={fileTypeData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={2}>
                    {fileTypeData.map((item, index) => (
                      <Cell key={item.name} fill={["#C97A3D", "#4C7A93", "#5B8266", "#B4432D", "#8FA096"][index % 5]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: "#141C17", border: "1px solid #25322A", fontSize: 10 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-[11px] text-inkFaint">
                No dataset loaded
              </div>
            )}
          </div>
          {fileTypeData.length > 0 && (
            <div className="grid grid-cols-2 gap-2 mt-2">
              {fileTypeData.map((item, index) => (
                <div key={item.name} className="flex items-center gap-2 text-[10px] text-inkMuted">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ background: ["#C97A3D", "#4C7A93", "#5B8266", "#B4432D", "#8FA096"][index % 5] }}
                  />
                  <span className="font-mono">{item.name}</span>
                  <span className="ml-auto">{item.value.toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid xl:grid-cols-3 gap-4">
        <div className="panel p-4">
          <div className="label-eyebrow">Review activity</div>
          <div className="text-[13px] font-semibold mt-1">Officer decisions</div>
          <div className="mt-5 space-y-3">
            <div className="flex justify-between text-[10.5px]"><span className="text-inkMuted">Tiger</span><span>{tigerDecisions}</span></div>
            <div className="flex justify-between text-[10.5px]"><span className="text-inkMuted">No tiger</span><span>{noTigerDecisions}</span></div>
            <div className="flex justify-between text-[10.5px]"><span className="text-inkMuted">Reviewed</span><span>{reviewDecisions.length}</span></div>
          </div>
        </div>

        <div className="panel p-4">
          <div className="label-eyebrow">Memory</div>
          <div className="text-[13px] font-semibold mt-1">Device allocation</div>
          {latest ? (
            <div className="mt-5 space-y-3 text-[10.5px]">
              <div className="flex justify-between"><span className="text-inkMuted">Total RAM</span><span>{latest.totalRamGb} GB</span></div>
              <div className="flex justify-between"><span className="text-inkMuted">Free RAM</span><span>{latest.freeRamGb} GB</span></div>
              <div className="flex justify-between"><span className="text-inkMuted">R.O.A.R. process</span><span>{latest.processRssMb} MB</span></div>
            </div>
          ) : (
            <div className="mt-5 text-[11px] text-inkFaint">Device metrics unavailable.</div>
          )}
        </div>

        <div className="panel p-4">
          <div className="label-eyebrow">Source</div>
          <div className="text-[13px] font-semibold mt-1">Current field dataset</div>
          <div className="mt-4 text-[11px] font-mono break-all text-inkMuted">
            {sourcePath || "No source selected"}
          </div>
        </div>
      </div>
    </div>
  );
}
