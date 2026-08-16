import { useRoarStore } from "../store/useRoarStore";

const alertTypes = [
  "Range centroid shift",
  "New station appearance",
  "Buffer / village movement",
  "Prolonged absence",
];

export default function AlertsScreen() {
  const { scan } = useRoarStore();

  return (
    <div className="p-6 max-w-[1000px] space-y-5">
      <div>
        <div className="label-eyebrow">Officer attention</div>
        <h2 className="text-2xl font-semibold mt-1">Alerts</h2>
        <p className="text-[12px] text-inkMuted mt-1">
          Movement and survey events are grouped by the analytical signal they represent.
        </p>
      </div>

      {!scan ? (
        <div className="panel p-10 text-center text-[12px] text-inkMuted">
          Import a camera-trap dataset to view alerts.
        </div>
      ) : (
        <div className="space-y-3">
          {alertTypes.map((title) => (
            <div key={title} className="panel p-4 flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-[0.12em] text-inkFaint">{title}</div>
                <div className="text-[12px] font-medium mt-1">No alert records in the current dataset.</div>
              </div>
              <span className="text-[10px] text-inkFaint">0</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
