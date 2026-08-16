import { useEffect, useMemo, useState } from "react";
import { readLocalImage } from "../services/roar";
import { useRoarStore } from "../store/useRoarStore";

export default function ReviewQueueScreen() {
  const { scan, reviewDecisions, addReviewDecision } = useRoarStore();
  const [selectedPath, setSelectedPath] = useState<string | null>(scan?.files[0]?.path ?? null);
  const [preview, setPreview] = useState<string | null>(null);

  const candidates = useMemo(
    () => scan?.files.filter((file) => !reviewDecisions.some((decision) => decision.path === file.path)) ?? [],
    [scan, reviewDecisions]
  );

  useEffect(() => {
    if (!selectedPath) {
      setPreview(null);
      return;
    }
    let active = true;
    void readLocalImage(selectedPath).then((data) => {
      if (active) setPreview(data);
    });
    return () => {
      active = false;
    };
  }, [selectedPath]);

  function decide(decision: "TIGER" | "NO_TIGER") {
    if (!selectedPath) return;
    const file = scan?.files.find((item) => item.path === selectedPath);
    if (!file) return;

    addReviewDecision({
      path: file.path,
      fileName: file.name,
      decision,
      reviewedAt: new Date().toISOString(),
    });

    const next = candidates.find((item) => item.path !== selectedPath);
    setSelectedPath(next?.path ?? null);
  }

  return (
    <div className="p-6 h-full flex flex-col gap-4">
      <div>
        <div className="label-eyebrow">Officer review</div>
        <h2 className="text-2xl font-semibold mt-1">Review Queue</h2>
        <p className="text-[12px] text-inkMuted mt-1">
          Review the actual source images and record a decision.
        </p>
      </div>

      {!scan ? (
        <div className="panel p-10 text-center text-[12px] text-inkMuted">
          Import a camera-trap folder to begin reviewing images.
        </div>
      ) : (
        <div className="flex-1 min-h-0 grid xl:grid-cols-[320px_1fr] gap-4">
          <div className="panel p-3 overflow-auto">
            <div className="flex items-center justify-between px-2 py-2">
              <div className="label-eyebrow">Images</div>
              <span className="text-[10px] text-inkFaint">{candidates.length}</span>
            </div>

            <div className="space-y-1.5">
              {candidates.slice(0, 300).map((file) => (
                <button
                  key={file.path}
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full text-left rounded px-3 py-2 border ${
                    file.path === selectedPath
                      ? "border-amber/50 bg-panelAlt"
                      : "border-transparent hover:bg-panelAlt/70"
                  }`}
                >
                  <div className="font-mono text-[10px] truncate">{file.name}</div>
                  <div className="text-[9px] text-inkFaint mt-0.5">{file.extension}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="panel p-4 flex flex-col min-h-0">
            {selectedPath ? (
              <>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="label-eyebrow">Selected image</div>
                    <div className="font-mono text-[11px] mt-1 truncate max-w-[720px]">
                      {selectedPath}
                    </div>
                  </div>
                </div>

                <div className="flex-1 min-h-0 mt-3 rounded-lg border border-border bg-panelAlt overflow-hidden flex items-center justify-center">
                  {preview ? (
                    <img src={preview} alt="Camera-trap source" className="max-w-full max-h-full object-contain" />
                  ) : (
                    <div className="text-[11px] text-inkFaint">Image preview unavailable.</div>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <button
                    onClick={() => decide("TIGER")}
                    className="px-4 py-2.5 rounded bg-moss/20 text-moss border border-moss/30 font-semibold text-[11px] hover:bg-moss/30"
                  >
                    Mark as Tiger
                  </button>
                  <button
                    onClick={() => decide("NO_TIGER")}
                    className="px-4 py-2.5 rounded bg-panelAlt text-inkMuted border border-border font-semibold text-[11px] hover:text-ink"
                  >
                    Mark as Blank / No Tiger
                  </button>
                </div>
              </>
            ) : (
              <div className="h-full flex items-center justify-center text-[11px] text-inkFaint">
                Review queue is clear.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
