export type Screen = "ingest" | "dashboard" | "review" | "map" | "cameras" | "reports" | "alerts";

export interface ScanFile {
  path: string;
  name: string;
  extension: string;
  sizeBytes: number;
  modifiedAt: string;
}

export interface ScanSnapshot {
  sourcePath: string;
  scannedAt: string;
  files: ScanFile[];
  imageCount: number;
  totalBytes: number;
  extensionCounts: Record<string, number>;
}

export interface ReviewDecision {
  path: string;
  fileName: string;
  decision: "TIGER" | "NO_TIGER";
  reviewedAt: string;
}

export interface TelemetrySample {
  timestamp: string;
  systemCpuPct: number;
  processCpuPct: number;
  ramUsedPct: number;
  processRssMb: number;
  totalRamGb: number;
  freeRamGb: number;
}

export interface DeviceTelemetry extends TelemetrySample {
  available: boolean;
}

export interface MapObservation {
  id: string;
  lat: number;
  lng: number;
  label: string;
  type: "station" | "observation";
}

export interface ExportResult {
  saved: boolean;
  filePath?: string;
}

export interface AppData {
  sourcePath: string | null;
  scan: ScanSnapshot | null;
  reviewDecisions: ReviewDecision[];
}
export interface TigerMapObservation {
  id: string;          // e.g. "TR-001"
  lat: number;
  lng: number;
  observedAt?: string;
  stationId?: string;
  confidence?: number;
}