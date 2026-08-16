import Sidebar from "./components/Sidebar";
import TopBar from "./components/TopBar";
import DashboardScreen from "./screens/DashboardScreen";
import IngestScreen from "./screens/IngestScreen";
import ReviewQueueScreen from "./screens/ReviewQueueScreen";
import MapScreen from "./screens/MapScreen";
import CameraTrapsScreen from "./screens/CameraTrapsScreen";
import ReportsScreen from "./screens/ReportsScreen";
import AlertsScreen from "./screens/AlertsScreen";
import { useRoarStore } from "./store/useRoarStore";
import { Screen } from "./types";

const TITLES: Record<Screen, string> = {
  ingest: "Import",
  dashboard: "Dashboard",
  review: "Review Queue",
  map: "Tiger Map",
  cameras: "Camera Traps",
  reports: "Reports & Analytics",
  alerts: "Alerts",
};

export default function App() {
  const { screen, setScreen } = useRoarStore();

  const activeAlerts = 0;
  const pendingReview = 0;

  const screenView = {
    ingest: <IngestScreen />,
    dashboard: <DashboardScreen />,
    review: <ReviewQueueScreen />,
    map: <MapScreen />,
    cameras: <CameraTrapsScreen />,
    reports: <ReportsScreen />,
    alerts: <AlertsScreen />,
  }[screen];

  return (
    <div className="h-screen flex">
      <Sidebar
        active={screen}
        onSelect={setScreen}
        pendingReview={pendingReview}
        activeAlerts={activeAlerts}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar title={TITLES[screen]} />
        <div className="flex-1 overflow-y-auto">{screenView}</div>
      </div>
    </div>
  );
}
