import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
export interface TigerMapObservation {
  id: string;
  lat: number;
  lng: number;
  stationId?: string;
  observedAt?: string;
  confidence?: number;
}

export interface CameraStation {
  id: string;
  lat: number;
  lng: number;
  zone?: "core" | "buffer" | "unknown";
}

interface MapScreenProps {
  tigerObservations?: TigerMapObservation[];
  cameraStations?: CameraStation[];
}

const PENCH_CENTER: [number, number] = [21.8225, 79.2685];

function createTigerIcon(id: string) {
  return L.divIcon({
    className: "roar-tiger-marker",
    html: `
      <div
        style="
          display:flex;
          flex-direction:column;
          align-items:center;
          width:76px;
          transform:translateY(-7px);
        "
      >
        <div
          style="
            width:36px;
            height:36px;
            border-radius:50%;
            background:#171a1d;
            border:2px solid #d5a54a;
            display:flex;
            align-items:center;
            justify-content:center;
            font-size:18px;
            box-shadow:0 4px 14px rgba(0,0,0,.42);
          "
        >
          🐅
        </div>

        <div
          style="
            margin-top:4px;
            padding:4px 8px;
            border-radius:5px;
            background:rgba(17,20,23,.96);
            border:1px solid rgba(213,165,74,.62);
            color:#f5f5f5;
            font:700 10px/1 Inter,Arial,sans-serif;
            letter-spacing:.04em;
            white-space:nowrap;
            box-shadow:0 3px 10px rgba(0,0,0,.3);
          "
        >
          ${id}
        </div>
      </div>
    `,
    iconSize: [76, 52],
    iconAnchor: [38, 45],
    popupAnchor: [0, -44],
  });
}

function formatDate(value?: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString();
}

export default function MapScreen({
  tigerObservations = [],
  cameraStations = [],
}: MapScreenProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  const tigerLayerRef = useRef<L.LayerGroup | null>(null);
  const stationLayerRef = useRef<L.LayerGroup | null>(null);

  const [selectedTigerId, setSelectedTigerId] = useState<string | null>(null);
  const [showTigers, setShowTigers] = useState(true);
  const [showStations, setShowStations] = useState(true);

  const selectedTiger = useMemo(
    () =>
      tigerObservations.find(
        (tiger) => tiger.id === selectedTigerId,
      ) ?? null,
    [tigerObservations, selectedTigerId],
  );

  /*
   * Create the Leaflet map only once.
   */
  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }

    const map = L.map(containerRef.current, {
      zoomControl: false,
      attributionControl: true,
      center: PENCH_CENTER,
      zoom: 11,
      minZoom: 8,
      maxZoom: 18,
    });

    mapRef.current = map;

    /*
     * Geographic basemap.
     *
     * For your final offline Electron package, replace this
     * URL with your locally packaged Pench tiles.
     *
     * Do not put a static Pench image over the map.
     */
    L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap contributors",
      },
    ).addTo(map);

    L.control
      .zoom({
        position: "bottomright",
      })
      .addTo(map);

    L.control
      .scale({
        imperial: false,
      })
      .addTo(map);

    tigerLayerRef.current = L.layerGroup().addTo(map);
    stationLayerRef.current = L.layerGroup().addTo(map);

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      window.clearTimeout(resizeTimer);

      tigerLayerRef.current?.clearLayers();
      stationLayerRef.current?.clearLayers();

      tigerLayerRef.current = null;
      stationLayerRef.current = null;

      map.remove();
      mapRef.current = null;
    };
  }, []);

  /*
   * Render real camera stations.
   */
  useEffect(() => {
    const layer = stationLayerRef.current;

    if (!layer) {
      return;
    }

    layer.clearLayers();

    if (!showStations) {
      return;
    }

    for (const station of cameraStations) {
      if (
        !Number.isFinite(station.lat) ||
        !Number.isFinite(station.lng)
      ) {
        continue;
      }

      const isCore = station.zone === "core";

      const marker = L.circleMarker(
        [station.lat, station.lng],
        {
          radius: 6,
          color: isCore ? "#E8ECE9" : "#89968F",
          weight: 2,
          fillColor: isCore ? "#E8ECE9" : "#89968F",
          fillOpacity: 0.82,
        },
      );

      marker.bindTooltip(
        `${station.id}${station.zone ? ` · ${station.zone}` : ""}`,
        {
          direction: "top",
          className: "roar-tooltip",
        },
      );

      marker.bindPopup(`
        <div style="
          min-width:180px;
          font-family:Inter,Arial,sans-serif;
        ">
          <div style="
            font-size:10px;
            text-transform:uppercase;
            letter-spacing:.08em;
            color:#71717a;
          ">
            Camera station
          </div>

          <div style="
            margin-top:4px;
            font-size:17px;
            font-weight:700;
          ">
            ${station.id}
          </div>

          ${
            station.zone
              ? `
                <div style="
                  margin-top:8px;
                  font-size:12px;
                ">
                  <strong>Zone:</strong> ${station.zone}
                </div>
              `
              : ""
          }

          <div style="
            margin-top:7px;
            font-size:11px;
            color:#71717a;
          ">
            ${station.lat.toFixed(5)}, ${station.lng.toFixed(5)}
          </div>
        </div>
      `);

      marker.addTo(layer);
    }
  }, [cameraStations, showStations]);

  /*
   * Render real tiger observations.
   */
  useEffect(() => {
    const layer = tigerLayerRef.current;

    if (!layer) {
      return;
    }

    layer.clearLayers();

    if (!showTigers) {
      return;
    }

    for (const tiger of tigerObservations) {
      if (
        !Number.isFinite(tiger.lat) ||
        !Number.isFinite(tiger.lng) ||
        !tiger.id
      ) {
        continue;
      }

      const marker = L.marker(
        [tiger.lat, tiger.lng],
        {
          icon: createTigerIcon(tiger.id),
          zIndexOffset: 1000,
        },
      );

      marker.bindTooltip(tiger.id, {
        direction: "top",
        className: "roar-tooltip",
        offset: [0, -38],
      });

      marker.bindPopup(`
        <div style="
          min-width:220px;
          font-family:Inter,Arial,sans-serif;
        ">
          <div style="
            font-size:10px;
            text-transform:uppercase;
            letter-spacing:.08em;
            color:#71717a;
          ">
            Tiger observation
          </div>

          <div style="
            margin-top:4px;
            font-size:19px;
            font-weight:700;
          ">
            ${tiger.id}
          </div>

          ${
            tiger.stationId
              ? `
                <div style="margin-top:9px;font-size:12px;">
                  <strong>Station:</strong> ${tiger.stationId}
                </div>
              `
              : ""
          }

          ${
            tiger.observedAt
              ? `
                <div style="margin-top:5px;font-size:12px;">
                  <strong>Observed:</strong>
                  ${formatDate(tiger.observedAt)}
                </div>
              `
              : ""
          }

          ${
            typeof tiger.confidence === "number"
              ? `
                <div style="margin-top:5px;font-size:12px;">
                  <strong>Identification:</strong>
                  ${tiger.confidence.toFixed(1)}%
                </div>
              `
              : ""
          }

          <div style="
            margin-top:9px;
            font-size:11px;
            color:#71717a;
          ">
            ${tiger.lat.toFixed(5)}, ${tiger.lng.toFixed(5)}
          </div>
        </div>
      `);

      marker.on("click", () => {
        setSelectedTigerId(tiger.id);
      });

      marker.addTo(layer);
    }
  }, [tigerObservations, showTigers]);

  /*
   * Fit the map to the actual data.
   *
   * No fabricated Pench polygon.
   * No fake bounds.
   */
  useEffect(() => {
    const map = mapRef.current;

    if (!map) {
      return;
    }

    const points: [number, number][] = [];

    tigerObservations.forEach((tiger) => {
      if (
        Number.isFinite(tiger.lat) &&
        Number.isFinite(tiger.lng)
      ) {
        points.push([tiger.lat, tiger.lng]);
      }
    });

    cameraStations.forEach((station) => {
      if (
        Number.isFinite(station.lat) &&
        Number.isFinite(station.lng)
      ) {
        points.push([station.lat, station.lng]);
      }
    });

    if (points.length === 0) {
      map.setView(PENCH_CENTER, 11);
      return;
    }

    if (points.length === 1) {
      map.setView(points[0], 13);
      return;
    }

    const bounds = L.latLngBounds(points);

    map.fitBounds(bounds, {
      padding: [45, 45],
      maxZoom: 14,
    });
  }, [tigerObservations, cameraStations]);

  function focusTiger(tiger: TigerMapObservation) {
    const map = mapRef.current;

    if (!map) {
      return;
    }

    setSelectedTigerId(tiger.id);

    map.flyTo(
      [tiger.lat, tiger.lng],
      14,
      {
        duration: 0.8,
      },
    );
  }

  return (
    <div className="p-6 h-full flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="label-eyebrow">
            Geospatial intelligence
          </div>

          <h2 className="text-2xl font-semibold mt-1">
            Tiger Map
          </h2>

          <p className="text-[12px] text-inkMuted mt-1">
            Camera stations and identified tiger observations across Pench Tiger Reserve.
          </p>
        </div>

        <div className="panel px-3 py-2 text-[10px] text-inkMuted">
          <span className="text-ink">
            {tigerObservations.length}
          </span>{" "}
          tiger observation
          {tigerObservations.length === 1 ? "" : "s"}
        </div>
      </div>

      <div className="flex-1 min-h-0 flex gap-4">
        <div className="flex-1 min-h-[540px] panel overflow-hidden relative">
          <div
            ref={containerRef}
            className="w-full h-full min-h-[540px]"
          />

          <div className="absolute top-3 left-3 z-[500] panel px-3 py-2 text-[10px]">
            <div className="font-semibold text-ink">
              PENCH TIGER RESERVE
            </div>

            <div className="text-inkMuted mt-0.5">
              Interactive geographic map
            </div>
          </div>

          <div className="absolute bottom-4 left-4 z-[500] panel px-3 py-2 text-[9px] text-inkMuted space-y-1.5">
            <div className="flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full"
                style={{
                  background: "#E8ECE9",
                }}
              />
              Core camera station
            </div>

            <div className="flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full"
                style={{
                  background: "#89968F",
                }}
              />
              Buffer camera station
            </div>

            <div className="flex items-center gap-2">
              <span
                className="text-[12px]"
              >
                🐅
              </span>
              Tiger observation
            </div>
          </div>
        </div>

        <aside className="w-80 shrink-0 space-y-3 overflow-y-auto">
          <div className="panel p-4">
            <div className="label-eyebrow">
              Map layers
            </div>

            <div className="space-y-3 mt-4">
              <label className="flex items-center justify-between">
                <span className="text-[11px] text-inkMuted">
                  Tiger observations
                </span>

                <input
                  type="checkbox"
                  checked={showTigers}
                  onChange={(event) =>
                    setShowTigers(event.target.checked)
                  }
                  className="accent-amber"
                />
              </label>

              <label className="flex items-center justify-between">
                <span className="text-[11px] text-inkMuted">
                  Camera stations
                </span>

                <input
                  type="checkbox"
                  checked={showStations}
                  onChange={(event) =>
                    setShowStations(event.target.checked)
                  }
                  className="accent-amber"
                />
              </label>
            </div>
          </div>

          <div className="panel p-4">
            <div className="label-eyebrow">
              Tiger observations
            </div>

            {tigerObservations.length === 0 ? (
              <div className="mt-4 text-[11px] text-inkFaint">
                No tiger observations available.
              </div>
            ) : (
              <div className="space-y-1.5 mt-3">
                {tigerObservations.map((tiger) => (
                  <button
                    key={`${tiger.id}-${tiger.lat}-${tiger.lng}`}
                    onClick={() => focusTiger(tiger)}
                    className={`w-full text-left p-3 rounded border transition ${
                      selectedTigerId === tiger.id
                        ? "border-amber/50 bg-panelAlt"
                        : "border-transparent hover:bg-panelAlt"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[15px]">
                        🐅
                      </span>

                      <span className="font-mono text-[11px] font-semibold">
                        {tiger.id}
                      </span>
                    </div>

                    {tiger.stationId && (
                      <div className="text-[9px] text-inkFaint mt-1.5">
                        Station {tiger.stationId}
                      </div>
                    )}

                    {tiger.observedAt && (
                      <div className="text-[9px] text-inkFaint mt-1">
                        {formatDate(tiger.observedAt)}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedTiger && (
            <div className="panel p-4">
              <div className="label-eyebrow">
                Selected tiger
              </div>

              <div className="text-lg font-semibold mt-1">
                {selectedTiger.id}
              </div>

              <div className="grid grid-cols-2 gap-3 mt-4">
                <div>
                  <span className="detail-label">
                    Station
                  </span>

                  <b>
                    {selectedTiger.stationId ?? "—"}
                  </b>
                </div>

                <div>
                  <span className="detail-label">
                    Confidence
                  </span>

                  <b>
                    {typeof selectedTiger.confidence === "number"
                      ? `${selectedTiger.confidence.toFixed(1)}%`
                      : "—"}
                  </b>
                </div>

                <div>
                  <span className="detail-label">
                    Latitude
                  </span>

                  <b>
                    {selectedTiger.lat.toFixed(5)}
                  </b>
                </div>

                <div>
                  <span className="detail-label">
                    Longitude
                  </span>

                  <b>
                    {selectedTiger.lng.toFixed(5)}
                  </b>
                </div>
              </div>

              <div className="mt-4 text-[9.5px] text-inkFaint">
                Observation location and tiger identity are supplied by the application data source.
              </div>
            </div>
          )}

          {cameraStations.length === 0 && (
            <div className="panel p-4 text-[10px] text-inkFaint">
              No camera-station data available.
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}