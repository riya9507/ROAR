# R.O.A.R. — Frontend

Electron + React + TypeScript frontend for the R.O.A.R. Pench Tiger Reserve workstation.

## Included

- Real local folder selection
- Recursive image inventory
- CSV export
- Real local image previews
- Officer review decisions
- Live CPU/RAM telemetry from the local device
- Dashboard charts using actual loaded source / telemetry
- Leaflet Pench map with OpenStreetMap street view when available
- Local Pench reference map fallback
- No fabricated production dataset

## Run

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

The frontend is designed to connect later to the local R.O.A.R. processing stack. This package intentionally does not implement model inference or a database.
