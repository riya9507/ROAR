import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("roar", {
  selectIngestFolder: (): Promise<string | null> =>
    ipcRenderer.invoke("roar:selectIngestFolder"),

  scanFolder: (folderPath: string) =>
    ipcRenderer.invoke("roar:scanFolder", folderPath),

  readImageData: (filePath: string): Promise<string | null> =>
    ipcRenderer.invoke("roar:readImageData", filePath),

  getTelemetry: () => ipcRenderer.invoke("roar:getTelemetry"),

  exportCsv: (payload: { filename: string; csv: string }) =>
    ipcRenderer.invoke("roar:exportCsv", payload),
});
