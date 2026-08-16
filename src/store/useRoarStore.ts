import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ReviewDecision, ScanSnapshot, Screen, TelemetrySample } from "../types";

interface RoarState {
  screen: Screen;
  sourcePath: string;
  scan: ScanSnapshot | null;
  reviewDecisions: ReviewDecision[];
  telemetry: TelemetrySample[];
  setScreen: (screen: Screen) => void;
  setSourcePath: (path: string) => void;
  setScan: (scan: ScanSnapshot | null) => void;
  addReviewDecision: (decision: ReviewDecision) => void;
  pushTelemetry: (sample: TelemetrySample) => void;
  resetSession: () => void;
}

export const useRoarStore = create<RoarState>()(
  persist(
    (set) => ({
      screen: "ingest",
      sourcePath: "",
      scan: null,
      reviewDecisions: [],
      telemetry: [],
      setScreen: (screen) => set({ screen }),
      setSourcePath: (sourcePath) => set({ sourcePath }),
      setScan: (scan) => set({ scan }),
      addReviewDecision: (decision) =>
        set((state) => ({
          reviewDecisions: [
            ...state.reviewDecisions.filter((item) => item.path !== decision.path),
            decision,
          ],
        })),
      pushTelemetry: (sample) =>
        set((state) => ({
          telemetry: [...state.telemetry, sample].slice(-30),
        })),
      resetSession: () =>
        set({
          sourcePath: "",
          scan: null,
          reviewDecisions: [],
          telemetry: [],
        }),
    }),
    {
      name: "roar-ui-state",
      partialize: (state) => ({
        sourcePath: state.sourcePath,
        scan: state.scan,
        reviewDecisions: state.reviewDecisions,
      }),
    }
  )
);
