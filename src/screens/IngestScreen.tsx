import { useMemo, useState } from "react";
import { useRoarStore } from "../store/useRoarStore";
import { exportCsv, scanFolder, selectSourceFolder } from "../services/roar";

function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

function csvEscape(value: unknown): string {
  const text = String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}

export default function IngestScreen() {
  const { sourcePath, scan, setSourcePath, setScan } = useRoarStore();
  const [pathInput, setPathInput] = useState(sourcePath);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const fileTypes = useMemo(
    () => Object.entries(scan?.extensionCounts ?? {}).sort((a, b) => b[1] - a[1]),
    [scan]
  );

  async function choose() {
    setError("");
    const selected = await selectSourceFolder();
    if (!selected) return;
    setPathInput(selected);
    setSourcePath(selected);
  }

  async function processFolder() {
    const pathValue = pathInput.trim();
    if (!pathValue) return;
    setBusy(true);
    setError("");

    try {
      const result = await scanFolder(pathValue);
      setSourcePath(pathValue);
      setScan(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to read the selected folder.");
      setScan(null);
    } finally {
      setBusy(false);
    }
  }

  async function downloadInventory() {
    if (!scan) return;
    const header = ["filename", "path", "extension", "size_bytes", "modified_at"];
    const rows = scan.files.map((file) =>
      [
        csvEscape(file.name),
        csvEscape(file.path),
        csvEscape(file.extension),
        file.sizeBytes,
        csvEscape(file.modifiedAt),
      ].join(",")
    );

    await exportCsv(
      "roar-camera-trap-inventory.csv",
      [header.join(","), ...rows].join("\n")
    );
  }

  return (
    <div className="p-6 space-y-5 max-w-[1250px]">
      <div>
        <div className="label-eyebrow">Camera-trap intake</div>
        <h2 className="text-2xl font-semibold mt-1">Import source</h2>
        <p className="text-[12px] text-inkMuted mt-1">
          Select the field folder exactly as it arrives from the camera or storage device.
        </p>
      </div>

      <div className="panel p-5">
        <div className="text-[13px] font-semibold">Source path</div>
        <div className="mt-3 flex gap-2">
          <input
            value={pathInput}
            onChange={(e) => {
              setPathInput(e.target.value);
              setSourcePath(e.target.value);
            }}
            className="flex-1 px-3 py-2.5 rounded bg-panelAlt border border-border text-[11px] font-mono"
          />
          <button
            onClick={choose}
            className="px-4 py-2.5 rounded border border-border text-[11px] font-medium hover:border-amber/50"
          >
            Browse
          </button>
          <button
            onClick={processFolder}
            disabled={busy || !pathInput.trim()}
            className="px-4 py-2.5 rounded bg-amber text-bg text-[11px] font-semibold disabled:opacity-40"
          >
            {busy ? "Reading..." : "Process"}
          </button>
        </div>

        {error && <div className="mt-3 text-[10.5px] text-danger">{error}</div>}
        {scan && (
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[10px] text-inkMuted">
            <span>Source: <b className="text-ink">{scan.sourcePath}</b></span>
            <span>Scanned: <b className="text-ink">{new Date(scan.scannedAt).toLocaleString()}</b></span>
            <span>Images: <b className="text-ink">{scan.imageCount.toLocaleString()}</b></span>
            <span>Size: <b className="text-ink">{formatBytes(scan.totalBytes)}</b></span>
          </div>
        )}
      </div>

      {scan && (
        <>
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            <div className="panel p-4">
              <div className="label-eyebrow">Images found</div>
              <div className="text-2xl font-mono mt-2">{scan.imageCount.toLocaleString()}</div>
            </div>
            <div className="panel p-4">
              <div className="label-eyebrow">Dataset size</div>
              <div className="text-2xl font-mono mt-2">{formatBytes(scan.totalBytes)}</div>
            </div>
            <div className="panel p-4">
              <div className="label-eyebrow">File types</div>
              <div className="text-2xl font-mono mt-2">{fileTypes.length}</div>
            </div>
            <div className="panel p-4">
              <div className="label-eyebrow">Inventory</div>
              <button
                onClick={downloadInventory}
                className="mt-2 px-3 py-1.5 rounded border border-border text-[10.5px] hover:border-amber/50"
              >
                Download CSV
              </button>
            </div>
          </div>

          <div className="grid xl:grid-cols-[1fr_0.9fr] gap-4">
            <div className="panel p-4">
              <div className="label-eyebrow">File distribution</div>
              <div className="mt-4 space-y-3">
                {fileTypes.map(([ext, count]) => {
                  const max = fileTypes[0]?.[1] ?? 1;
                  const width = (count / max) * 100;
                  return (
                    <div key={ext}>
                      <div className="flex justify-between text-[10px] mb-1">
                        <span className="font-mono">{ext}</span>
                        <span className="text-inkMuted">{count.toLocaleString()}</span>
                      </div>
                      <div className="h-2 rounded bg-panelAlt overflow-hidden">
                        <div className="h-full bg-signal rounded" style={{ width: `${width}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="panel p-4">
              <div className="label-eyebrow">Recent files</div>
              <div className="mt-3 space-y-2 max-h-72 overflow-auto">
                {scan.files.slice(0, 12).map((file) => (
                  <div key={file.path} className="px-3 py-2 bg-panelAlt rounded border border-border">
                    <div className="font-mono text-[10.5px] truncate">{file.name}</div>
                    <div className="text-[9px] text-inkFaint mt-0.5">
                      {file.extension} · {formatBytes(file.sizeBytes)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
