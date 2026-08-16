import { DeviceTelemetry, ExportResult, ScanSnapshot } from "./types";

declare global {
  interface Window {
    roar: {
      selectIngestFolder: () => Promise<string | null>;
      scanFolder: (folderPath: string) => Promise<ScanSnapshot>;
      readImageData: (filePath: string) => Promise<string | null>;
      getTelemetry: () => Promise<DeviceTelemetry>;
      exportCsv: (payload: { filename: string; csv: string }) => Promise<ExportResult>;
    };
  }
}

export {};
