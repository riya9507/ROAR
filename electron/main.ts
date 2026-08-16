import { app, BrowserWindow, dialog, ipcMain } from "electron";
import fs from "fs";
import os from "os";
import path from "path";

const isDev = !app.isPackaged;

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".tif", ".tiff", ".webp"]);
const MIME_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".tif": "image/tiff",
  ".tiff": "image/tiff",
  ".webp": "image/webp",
};

let lastCpu = process.cpuUsage();
let lastCpuTime = process.hrtime.bigint();
let lastSystemTimes: { idle: number; total: number } | null = null;

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: "#0D1310",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) {
    win.loadURL("http://localhost:5173");
  } else {
    win.loadFile(path.join(__dirname, "../dist/index.html"));
  }
}

function scanDirectory(rootPath: string) {
  const files: Array<{
    path: string;
    name: string;
    extension: string;
    sizeBytes: number;
    modifiedAt: string;
  }> = [];
  const extensionCounts: Record<string, number> = {};
  let totalBytes = 0;

  const walk = (current: string) => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      if (entry.name.startsWith(".")) continue;
      const fullPath = path.join(current, entry.name);
      try {
        if (entry.isDirectory()) {
          walk(fullPath);
          continue;
        }

        if (!entry.isFile()) continue;
        const extension = path.extname(entry.name).toLowerCase();
        if (!IMAGE_EXTENSIONS.has(extension)) continue;

        const stat = fs.statSync(fullPath);
        const normalizedExtension = extension.replace(".", "").toUpperCase();
        extensionCounts[normalizedExtension] = (extensionCounts[normalizedExtension] ?? 0) + 1;
        totalBytes += stat.size;

        files.push({
          path: fullPath,
          name: entry.name,
          extension: normalizedExtension,
          sizeBytes: stat.size,
          modifiedAt: stat.mtime.toISOString(),
        });
      } catch {
        // Skip individual unreadable entries without failing the scan.
      }
    }
  };

  walk(rootPath);

  return {
    sourcePath: rootPath,
    scannedAt: new Date().toISOString(),
    files,
    imageCount: files.length,
    totalBytes,
    extensionCounts,
  };
}

ipcMain.handle("roar:selectIngestFolder", async () => {
  const result = await dialog.showOpenDialog({
    properties: ["openDirectory"],
    title: "Select camera-trap source folder",
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

ipcMain.handle("roar:scanFolder", async (_event, folderPath: string) => {
  if (!folderPath || typeof folderPath !== "string") {
    throw new Error("A source folder is required.");
  }
  const resolved = path.resolve(folderPath);
  const stat = fs.statSync(resolved);
  if (!stat.isDirectory()) {
    throw new Error("The selected source is not a folder.");
  }
  return scanDirectory(resolved);
});

ipcMain.handle("roar:readImageData", async (_event, filePath: string) => {
  if (!filePath || typeof filePath !== "string") return null;
  try {
    const ext = path.extname(filePath).toLowerCase();
    const mime = MIME_TYPES[ext];
    if (!mime) return null;
    const data = fs.readFileSync(path.resolve(filePath));
    return `data:${mime};base64,${data.toString("base64")}`;
  } catch {
    return null;
  }
});

ipcMain.handle("roar:getTelemetry", async () => {
  const now = process.hrtime.bigint();
  const elapsedMicros = Number(now - lastCpuTime) / 1000;
  const usage = process.cpuUsage(lastCpu);
  const processCpuPct = elapsedMicros > 0
    ? Math.min(100, ((usage.user + usage.system) / elapsedMicros) * 100)
    : 0;

  lastCpu = process.cpuUsage();
  lastCpuTime = now;

  const cpus = os.cpus();
  let total = 0;
  let idle = 0;
  for (const cpu of cpus) {
    const times = cpu.times;
    total += times.user + times.nice + times.sys + times.irq + times.idle;
    idle += times.idle;
  }

  let systemCpuPct = 0;
  if (lastSystemTimes) {
    const totalDelta = total - lastSystemTimes.total;
    const idleDelta = idle - lastSystemTimes.idle;
    systemCpuPct = totalDelta > 0 ? ((totalDelta - idleDelta) / totalDelta) * 100 : 0;
  }
  lastSystemTimes = { idle, total };

  const totalRam = os.totalmem();
  const freeRam = os.freemem();
  const usedRam = totalRam - freeRam;
  const coreCount = Math.max(cpus.length, 1);
  const normalizedProcessCpu = Math.min(
    100,
    ((usage.user + usage.system) / Math.max(elapsedMicros, 1) / coreCount) * 100
  );

  return {
    available: true,
    timestamp: new Date().toISOString(),
    systemCpuPct: Number(systemCpuPct.toFixed(1)),
    processCpuPct: Number(normalizedProcessCpu.toFixed(1)),
    ramUsedPct: Number(((usedRam / totalRam) * 100).toFixed(1)),
    processRssMb: Number((process.memoryUsage().rss / 1024 / 1024).toFixed(1)),
    totalRamGb: Number((totalRam / 1024 ** 3).toFixed(2)),
    freeRamGb: Number((freeRam / 1024 ** 3).toFixed(2)),
  };
});

ipcMain.handle("roar:exportCsv", async (_event, payload: { filename: string; csv: string }) => {
  if (!payload || typeof payload.csv !== "string") {
    throw new Error("CSV payload is required.");
  }

  const result = await dialog.showSaveDialog({
    title: "Save R.O.A.R. CSV",
    defaultPath: payload.filename || "roar-export.csv",
    filters: [{ name: "CSV", extensions: ["csv"] }],
  });

  if (result.canceled || !result.filePath) return { saved: false };

  fs.writeFileSync(result.filePath, payload.csv, "utf8");
  return { saved: true, filePath: result.filePath };
});

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
