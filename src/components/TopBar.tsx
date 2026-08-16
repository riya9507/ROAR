import { useEffect, useState } from "react";
import { getTelemetry } from "../services/roar";
import { DeviceTelemetry } from "../types";

export default function TopBar({ title }: { title: string }) {
  const [telemetry, setTelemetry] = useState<DeviceTelemetry | null>(null);

  useEffect(() => {
    let active = true;

    const pull = async () => {
      const next = await getTelemetry();
      if (active) setTelemetry(next);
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
  }, []);

  return (
    <header className="h-14 border-b border-border bg-bg flex items-center justify-between px-6">
      <h1 className="text-[15px] font-semibold tracking-tight">{title}</h1>

      <div className="flex items-center gap-5">
        {telemetry?.available && (
          <div className="hidden xl:flex items-center gap-4">
            <div className="text-right">
              <div className="text-[9px] text-inkFaint uppercase tracking-wide">CPU</div>
              <div className="font-mono text-[11px]">{telemetry.systemCpuPct.toFixed(1)}%</div>
            </div>
            <div className="text-right">
              <div className="text-[9px] text-inkFaint uppercase tracking-wide">RAM</div>
              <div className="font-mono text-[11px]">{telemetry.ramUsedPct.toFixed(1)}%</div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <span className="w-8 h-8 rounded-full border border-border bg-panelAlt flex items-center justify-center text-[11px] font-semibold">
            FO
          </span>
          <span className="text-left hidden sm:block">
            <span className="block text-[11px] font-medium">Field Officer</span>
            <span className="block text-[9px] text-inkFaint">Local session</span>
          </span>
        </div>
      </div>
    </header>
  );
}
