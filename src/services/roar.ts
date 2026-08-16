import { DeviceTelemetry, ExportResult, ScanSnapshot } from "../types";

export const hasElectronBridge = () =>
  typeof window !== "undefined" && Boolean(window.roar);

export async function selectSourceFolder(): Promise<string | null> {
  if (!hasElectronBridge()) return null;
  return window.roar.selectIngestFolder();
}

export async function scanFolder(folderPath: string): Promise<ScanSnapshot> {
  if (!hasElectronBridge()) {
    throw new Error("Folder scanning is available in the desktop application.");
  }
  return window.roar.scanFolder(folderPath);
}

export async function readLocalImage(filePath: string): Promise<string | null> {
  if (!hasElectronBridge()) return null;
  return window.roar.readImageData(filePath);
}

export async function getTelemetry(): Promise<DeviceTelemetry> {
  if (!hasElectronBridge()) {
    return {
      available: false,
      timestamp: new Date().toISOString(),
      systemCpuPct: 0,
      processCpuPct: 0,
      ramUsedPct: 0,
      processRssMb: 0,
      totalRamGb: 0,
      freeRamGb: 0,
    };
  }
  return window.roar.getTelemetry();
}

export async function exportCsv(filename: string, csv: string): Promise<ExportResult> {
  if (!hasElectronBridge()) {
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
    return { saved: true };
  }
  return window.roar.exportCsv({ filename, csv });
}
