import { useEffect, useState } from "react";
import { readLocalImage } from "../services/roar";
import { useRoarStore } from "../store/useRoarStore";

export default function AnalysisScreen() {
  const { scan } = useRoarStore();
  const [selectedPath, setSelectedPath] = useState<string | null>(scan?.files[0]?.path ?? null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedPath) return;
    let active = true;
    void readLocalImage(selectedPath).then((data) => {
      if (active) setPreview(data);
    });
    return () => { active = false; };
  }, [selectedPath]);

  return (
    <div className="p-6 h-full">
      <div className="panel p-5 h-full flex flex-col">
        <div className="label-eyebrow">Image workspace</div>
        <h2 className="text-2xl font-semibold mt-1">Image Analysis</h2>
        {!scan ? (
          <div className="flex-1 flex items-center justify-center text-[12px] text-inkFaint">
            Import a camera-trap folder to browse images.
          </div>
        ) : (
          <div className="mt-4 flex-1 grid xl:grid-cols-[280px_1fr] gap-4 min-h-0">
            <div className="overflow-auto space-y-1">
              {scan.files.slice(0, 250).map((file) => (
                <button
                  key={file.path}
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full text-left px-3 py-2 rounded border ${
                    file.path === selectedPath ? "border-amber/50 bg-panelAlt" : "border-transparent hover:bg-panelAlt/70"
                  }`}
                >
                  <div className="font-mono text-[10px] truncate">{file.name}</div>
                  <div className="text-[9px] text-inkFaint">{file.extension}</div>
                </button>
              ))}
            </div>
            <div className="rounded-lg border border-border bg-panelAlt flex items-center justify-center overflow-hidden">
              {preview ? (
                <img src={preview} alt="Camera-trap image" className="max-h-full max-w-full object-contain" />
              ) : (
                <span className="text-[11px] text-inkFaint">Select an image</span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
