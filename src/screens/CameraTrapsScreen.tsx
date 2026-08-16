import { useMemo } from "react";
import { useRoarStore } from "../store/useRoarStore";
import { exportCsv } from "../services/roar";

export default function CameraTrapsScreen() {
  const { scan, reviewDecisions } = useRoarStore();

  const csv = useMemo(() => {
    if (!scan) return "";
    const header = ["filename", "path", "extension", "size_bytes", "modified_at", "review_decision"];
    const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const rows = scan.files.map((file) => {
      const decision = reviewDecisions.find((item) => item.path === file.path)?.decision ?? "";
      return [
        escape(file.name),
        escape(file.path),
        escape(file.extension),
        file.sizeBytes,
        escape(file.modifiedAt),
        escape(decision),
      ].join(",");
    });
    return [header.join(","), ...rows].join("\n");
  }, [scan, reviewDecisions]);

  if (!scan) {
    return (
      <div className="p-6">
        <div className="panel p-10 text-center text-[12px] text-inkMuted">
          Import a camera-trap folder to view the source inventory.
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-5 max-w-[1300px]">
      <div className="flex items-center justify-between">
        <div>
          <div className="label-eyebrow">Field inventory</div>
          <h2 className="text-2xl font-semibold mt-1">Camera Traps</h2>
          <p className="text-[12px] text-inkMuted mt-1">{scan.sourcePath}</p>
        </div>
        <button
          onClick={() => exportCsv("roar-camera-trap-inventory.csv", csv)}
          className="px-3 py-2 rounded border border-border text-[10.5px] hover:border-amber/50"
        >
          Download CSV
        </button>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="panel p-4"><div className="label-eyebrow">Images</div><div className="text-2xl font-mono mt-2">{scan.imageCount.toLocaleString()}</div></div>
        <div className="panel p-4"><div className="label-eyebrow">Reviewed</div><div className="text-2xl font-mono mt-2">{reviewDecisions.length}</div></div>
        <div className="panel p-4"><div className="label-eyebrow">Tiger decisions</div><div className="text-2xl font-mono mt-2">{reviewDecisions.filter((item) => item.decision === "TIGER").length}</div></div>
        <div className="panel p-4"><div className="label-eyebrow">No-tiger decisions</div><div className="text-2xl font-mono mt-2">{reviewDecisions.filter((item) => item.decision === "NO_TIGER").length}</div></div>
      </div>

      <div className="panel p-4">
        <div className="label-eyebrow">Source inventory</div>
        <div className="mt-3 max-h-[520px] overflow-auto">
          <table className="w-full text-[10.5px]">
            <thead className="sticky top-0 bg-panel">
              <tr className="border-b border-border">
                <th className="text-left py-2">Filename</th>
                <th className="text-left py-2">Type</th>
                <th className="text-right py-2">Size</th>
                <th className="text-left py-2 pl-4">Modified</th>
                <th className="text-left py-2 pl-4">Review</th>
              </tr>
            </thead>
            <tbody>
              {scan.files.map((file) => {
                const decision = reviewDecisions.find((item) => item.path === file.path)?.decision;
                return (
                  <tr key={file.path} className="border-b border-border/70">
                    <td className="py-2 pr-3 font-mono max-w-[420px] truncate">{file.name}</td>
                    <td className="py-2 text-inkMuted">{file.extension}</td>
                    <td className="py-2 text-right text-inkMuted">{Math.round(file.sizeBytes / 1024)} KB</td>
                    <td className="py-2 pl-4 text-inkFaint">{new Date(file.modifiedAt).toLocaleString()}</td>
                    <td className="py-2 pl-4">{decision ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
