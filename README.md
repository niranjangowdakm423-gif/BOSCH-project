# BOSCH × Condense — Real-Time EV Battery & Charging Intelligence (Configure 2026)

Full-stack, real-time EV Battery & Charging Intelligence web application connecting to a **Condense (Apache Kafka)** streaming backend for the **Configure 2026 Hackathon**.

---

## Architecture & Folder Structure

```text
BOSch/
├── simulator/
│   ├── simulate_ev.py       # Confluent Kafka (SASL_SSL) 1.5s EV telemetry & charger stream producer
│   ├── routes_data.py       # High-res waypoints & elevation profiles (Bengaluru→Nandi Hills, Bengaluru→Mysuru)
│   ├── requirements.txt
│   ├── .env                 # Condense SASL_SSL / bootstrap servers configuration
│   └── .env.example
├── backend/
│   ├── main.py              # FastAPI + Condense Kafka consumer/producer + WebSocket (/ws) broadcaster
│   ├── intelligence_engine.py # Real-time computation of the 4 EV Intelligence Modules
│   ├── requirements.txt
│   └── .env
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js       # Proxies /api & /ws to FastAPI backend on port 8000
│   ├── tailwind.config.js
│   └── src/
│       ├── App.jsx
│       ├── components/
│       │   ├── RouteElevationMap.jsx       # Live Leaflet/OSM route map with elevation gradient coloring
│       │   ├── SocComparisonGauge.jsx      # Real-time SoC vs. Required-SoC dual concentric gauge & breakdown
│       │   ├── IntelligenceModulesGrid.jsx # Modules 2, 3, and 4 telemetry cards & interactive Eco-Coach
│       │   └── LiveAlertFeed.jsx           # Live `ev-alerts` feed & Condense Kafka topic payload inspector
└── start_all.sh             # One-command launcher for backend, simulator, and frontend
```

---

## The 4 Real-Time Intelligence Modules (`/backend/intelligence_engine.py`)

1. **Module 1 — Topography & Curve Range Engine (`M1_TOPOGRAPHY_RANGE`)**:
   - Integrates remaining route elevation gain ($\Delta h_{\text{up}}$), downhill regenerative braking recovery ($\Delta h_{\text{down}}$ at 64% capture efficiency), road curvature penalty ($\text{curvature\_deg}$), aerodynamic drag ($v^2$), and cabin HVAC load ($\text{ac\_kw}$).
   - Flags `IMPOSSIBLE_SINGLE_CHARGE` whenever Required SoC exceeds `100%` or current available `soc`.
2. **Module 2 — Smart Charger Rerouter (`M2_SMART_REROUTER`)**:
   - Monitors live corridor fast-chargers (`ONLINE`, `FAULT`, queue wait time, available stalls, kW power rating) on topic `charger-status`.
   - Automatically recommends and locks in the optimal reachable working charger before SoC drops below `15%` or when a primary station reports a `FAULT`.
3. **Module 3 — Thermal Stress & SoH Guard (`M3_THERMAL_SOH_GUARD`)**:
   - Detects battery pack cell temperature spikes (`> 42.0°C`) or high current / C-rate draw (`> 165A` / `> 1.05C`).
   - Emits live liquid chiller boost modes, inverter power derating limits, and cabin AC load shedding directives to protect State of Health (`SoH %`).
4. **Module 4 — Dynamic Eco-Coach (`M4_DYNAMIC_ECO_COACH`)**:
   - Dynamically solves for the exact **Max Speed Cap (`km/h`)** and **AC Reduction (`%` / `kW`)** required to reach the destination summit or nearest working charger with a safe reserve buffer.

---

## Running the Stack

### 1. Configure Condense (Apache Kafka) Credentials
Update `simulator/.env` and `backend/.env` with your Condense SASL_SSL bootstrap servers and credentials:
```env
KAFKA_BOOTSTRAP_SERVERS=broker.condense.io:9093
KAFKA_SECURITY_PROTOCOL=SASL_SSL
KAFKA_SASL_MECHANISM=PLAIN
KAFKA_SASL_USERNAME=your-condense-api-key
KAFKA_SASL_PASSWORD=your-condense-api-secret
```

### 2. Start Backend (`/backend`)
```bash
cd backend
../.venv/bin/uvicorn main:app --host 0.0.0.0 --port 8000
```

### 3. Start EV Telemetry Simulator (`/simulator`)
```bash
cd simulator
../.venv/bin/python simulate_ev.py --route nandi_hills --interval 1.5
```

### 4. Start React + Vite Dashboard (`/frontend`)
```bash
cd frontend
npm run dev
```
Open **http://localhost:5173** in your browser.
