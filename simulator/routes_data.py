"""
Global EV Route Catalog & Real-Time Worldwide Route/Elevation Builder
for Configure 2026 Hackathon (BOSCH x Condense).

Features:
1. Built-in Global Featured Routes across India, Europe, North America, and Asia:
   - `nandi_hills`: Bengaluru -> Nandi Hills Summit (India)
   - `mysuru`: Bengaluru -> Mysuru Expressway NH-275 (India)
   - `mumbai_lonavala`: Mumbai -> Lonavala Bhor Ghat Climb (India)
   - `stuttgart_innsbruck`: Stuttgart (Bosch HQ) -> Innsbruck Tyrol Alps (Germany/Austria)
   - `sf_tahoe`: San Francisco -> Lake Tahoe Sierra Nevada Climb (USA)
   - `tokyo_fuji`: Tokyo -> Mt. Fuji 5th Station Alpine Ascent (Japan)
2. Dynamic Worldwide Route Engine (`build_world_route`):
   - Geocodes ANY origin & destination on Earth via OpenStreetMap Nominatim
   - Fetches real road geometry via OSRM Global Routing API
   - Fetches real 90m SRTM terrain elevation in meters via Open-Meteo Global DEM API
   - Computes road curvature (degrees) from bearing deflections & synthesizes corridor DC fast chargers
"""

from typing import Dict, List, Any, Optional, Tuple
import math
import re
import time
import requests

HTTP_HEADERS = {
    "User-Agent": "BoschCondenseEVIntelligence/2026.2 (Configure2026-Hackathon-Global)"
}

ROUTES: Dict[str, Dict[str, Any]] = {
    "nandi_hills": {
        "id": "nandi_hills",
        "name": "Bengaluru → Nandi Hills Summit",
        "country": "India",
        "region": "NH-44 North & SH-104 Alpine Hairpins",
        "total_distance_km": 61.8,
        "battery_capacity_kwh": 75.0,
        "vehicle_mass_kg": 2180.0,
        "default_start_soc": 78.0,
        "description": "Urban exit via Hebbal & Yelahanka followed by a 560m vertical ascent across 38 tight hairpin turns on Nandi Ghat.",
        "waypoints": [
            {"name": "MG Road / Cubbon Park", "lat": 12.9756, "lon": 77.5995, "elevation_m": 918.0, "curvature_deg": 6.0, "target_speed_kmh": 45.0, "dist_km": 0.0},
            {"name": "Mekhri Circle", "lat": 13.0145, "lon": 77.5858, "elevation_m": 925.0, "curvature_deg": 8.5, "target_speed_kmh": 55.0, "dist_km": 4.8},
            {"name": "Hebbal Flyover", "lat": 13.0358, "lon": 77.5970, "elevation_m": 904.0, "curvature_deg": 14.0, "target_speed_kmh": 62.0, "dist_km": 7.6},
            {"name": "Kodigehalli Gate", "lat": 13.0630, "lon": 77.5934, "elevation_m": 908.0, "curvature_deg": 4.0, "target_speed_kmh": 75.0, "dist_km": 10.8},
            {"name": "Yelahanka Bypass", "lat": 13.1007, "lon": 77.5963, "elevation_m": 915.0, "curvature_deg": 5.5, "target_speed_kmh": 82.0, "dist_km": 15.2},
            {"name": "IAF Station Yelahanka", "lat": 13.1361, "lon": 77.6085, "elevation_m": 912.0, "curvature_deg": 3.0, "target_speed_kmh": 88.0, "dist_km": 19.4},
            {"name": "Chikkajala Toll Plaza", "lat": 13.1755, "lon": 77.6320, "elevation_m": 906.0, "curvature_deg": 4.5, "target_speed_kmh": 85.0, "dist_km": 24.6},
            {"name": "KIAL Airport Trumpet", "lat": 13.1986, "lon": 77.6510, "elevation_m": 915.0, "curvature_deg": 18.0, "target_speed_kmh": 76.0, "dist_km": 28.2},
            {"name": "Devanahalli Fort Bypass", "lat": 13.2465, "lon": 77.7018, "elevation_m": 908.0, "curvature_deg": 9.0, "target_speed_kmh": 84.0, "dist_km": 35.8},
            {"name": "Rani Cross Junction", "lat": 13.2852, "lon": 77.7112, "elevation_m": 914.0, "curvature_deg": 12.0, "target_speed_kmh": 78.0, "dist_km": 40.3},
            {"name": "Karahalli Cross (SH-104 Turn)", "lat": 13.3145, "lon": 77.6942, "elevation_m": 928.0, "curvature_deg": 24.0, "target_speed_kmh": 65.0, "dist_km": 44.5},
            {"name": "Nandi Village Approach", "lat": 13.3442, "lon": 77.6915, "elevation_m": 952.0, "curvature_deg": 16.5, "target_speed_kmh": 58.0, "dist_km": 48.2},
            {"name": "Nandi Foothills Checkpost", "lat": 13.3568, "lon": 77.6968, "elevation_m": 988.0, "curvature_deg": 28.0, "target_speed_kmh": 50.0, "dist_km": 50.6},
            {"name": "Hairpin Bend #06 (Lower Ghat)", "lat": 13.3620, "lon": 77.6945, "elevation_m": 1068.0, "curvature_deg": 42.5, "target_speed_kmh": 42.0, "dist_km": 52.8},
            {"name": "Hairpin Bend #14 (Mid Cliff)", "lat": 13.3654, "lon": 77.6895, "elevation_m": 1164.0, "curvature_deg": 51.0, "target_speed_kmh": 38.0, "dist_km": 55.1},
            {"name": "Hairpin Bend #22 (Tipu Drop View)", "lat": 13.3678, "lon": 77.6860, "elevation_m": 1272.0, "curvature_deg": 58.5, "target_speed_kmh": 35.0, "dist_km": 57.4},
            {"name": "Hairpin Bend #31 (Upper Ridge)", "lat": 13.3694, "lon": 77.6844, "elevation_m": 1384.0, "curvature_deg": 63.0, "target_speed_kmh": 32.0, "dist_km": 59.6},
            {"name": "Nandi Hills Summit Arch", "lat": 13.3702, "lon": 77.6835, "elevation_m": 1478.0, "curvature_deg": 36.0, "target_speed_kmh": 28.0, "dist_km": 61.8}
        ],
        "chargers": [
            {
                "charger_id": "CHG-BLR-YEL-01",
                "name": "Bosch GridMax Yelahanka Hub",
                "operator": "Bosch ChargeNet",
                "lat": 13.1032,
                "lon": 77.5978,
                "elevation_m": 914.0,
                "distance_along_route_km": 15.5,
                "detour_km": 0.4,
                "max_power_kw": 150.0,
                "total_stalls": 6,
                "available_stalls": 4,
                "queue_count": 0,
                "estimated_wait_min": 0,
                "status": "ONLINE",
                "price_inr_per_kwh": 18.5
            },
            {
                "charger_id": "CHG-BLR-KIA-02",
                "name": "Kempegowda Airport SuperHub",
                "operator": "Tata Power EZ / Bosch",
                "lat": 13.2012,
                "lon": 77.6540,
                "elevation_m": 915.0,
                "distance_along_route_km": 28.6,
                "detour_km": 0.8,
                "max_power_kw": 240.0,
                "total_stalls": 8,
                "available_stalls": 5,
                "queue_count": 0,
                "estimated_wait_min": 0,
                "status": "ONLINE",
                "price_inr_per_kwh": 21.0
            },
            {
                "charger_id": "CHG-BLR-DEV-03",
                "name": "Devanahalli Highway Plaza DC",
                "operator": "Zeon FastCharge",
                "lat": 13.2490,
                "lon": 77.7035,
                "elevation_m": 909.0,
                "distance_along_route_km": 36.1,
                "detour_km": 0.3,
                "max_power_kw": 120.0,
                "total_stalls": 4,
                "available_stalls": 2,
                "queue_count": 1,
                "estimated_wait_min": 4,
                "status": "ONLINE",
                "price_inr_per_kwh": 19.0
            },
            {
                "charger_id": "CHG-BLR-NAN-04",
                "name": "Nandi Foothills Basecamp UltraDC",
                "operator": "Bosch Alpine Grid",
                "lat": 13.3460,
                "lon": 77.6922,
                "elevation_m": 954.0,
                "distance_along_route_km": 48.5,
                "detour_km": 0.2,
                "max_power_kw": 180.0,
                "total_stalls": 4,
                "available_stalls": 3,
                "queue_count": 0,
                "estimated_wait_min": 0,
                "status": "ONLINE",
                "price_inr_per_kwh": 20.5
            }
        ]
    },
    "mysuru": {
        "id": "mysuru",
        "name": "Bengaluru → Mysuru Expressway",
        "country": "India",
        "region": "NH-275 Access-Controlled 10-Lane Corridor",
        "total_distance_km": 143.4,
        "battery_capacity_kwh": 75.0,
        "vehicle_mass_kg": 2180.0,
        "default_start_soc": 76.0,
        "description": "High-speed 100 km/h intercity expressway across rolling Deccan granite terrain via Ramanagara, Channapatna, and Mandya.",
        "waypoints": [
            {"name": "Nayandahalli Junction", "lat": 12.9416, "lon": 77.5231, "elevation_m": 895.0, "curvature_deg": 7.0, "target_speed_kmh": 60.0, "dist_km": 0.0},
            {"name": "Kengeri NICE Road Entry", "lat": 12.9082, "lon": 77.4820, "elevation_m": 838.0, "curvature_deg": 9.5, "target_speed_kmh": 85.0, "dist_km": 9.5},
            {"name": "Kumbalgodu Flyover", "lat": 12.8780, "lon": 77.4435, "elevation_m": 808.0, "curvature_deg": 6.0, "target_speed_kmh": 95.0, "dist_km": 16.4},
            {"name": "Bidadi Industrial Bypass", "lat": 12.7985, "lon": 77.3865, "elevation_m": 782.0, "curvature_deg": 11.0, "target_speed_kmh": 98.0, "dist_km": 28.8},
            {"name": "Ramanagara Rocky Hills", "lat": 12.7210, "lon": 77.2815, "elevation_m": 747.0, "curvature_deg": 22.0, "target_speed_kmh": 92.0, "dist_km": 44.2},
            {"name": "Channapatna Bypass Viaduct", "lat": 12.6518, "lon": 77.2065, "elevation_m": 739.0, "curvature_deg": 14.5, "target_speed_kmh": 100.0, "dist_km": 56.8},
            {"name": "Somanahalli Ridge", "lat": 12.6110, "lon": 77.1210, "elevation_m": 756.0, "curvature_deg": 18.0, "target_speed_kmh": 98.0, "dist_km": 68.4},
            {"name": "Maddur Shimsha River Bridge", "lat": 12.5842, "lon": 77.0445, "elevation_m": 665.0, "curvature_deg": 8.0, "target_speed_kmh": 102.0, "dist_km": 79.5},
            {"name": "Gejjalagere Corridor", "lat": 12.5590, "lon": 76.9680, "elevation_m": 682.0, "curvature_deg": 6.5, "target_speed_kmh": 100.0, "dist_km": 90.2},
            {"name": "Mandya Sugar City Bypass", "lat": 12.5225, "lon": 76.8950, "elevation_m": 678.0, "curvature_deg": 12.0, "target_speed_kmh": 96.0, "dist_km": 101.6},
            {"name": "Tubinkere Ridge Ascent", "lat": 12.4680, "lon": 76.8010, "elevation_m": 728.0, "curvature_deg": 19.5, "target_speed_kmh": 90.0, "dist_km": 115.4},
            {"name": "Srirangapatna Cauvery Crossing", "lat": 12.4180, "lon": 76.7040, "elevation_m": 679.0, "curvature_deg": 16.0, "target_speed_kmh": 82.0, "dist_km": 128.8},
            {"name": "Columbia Asia Mysuru Ring", "lat": 12.3490, "lon": 76.6620, "elevation_m": 742.0, "curvature_deg": 14.0, "target_speed_kmh": 65.0, "dist_km": 137.9},
            {"name": "Mysuru Palace North Gate", "lat": 12.3052, "lon": 76.6552, "elevation_m": 763.0, "curvature_deg": 9.0, "target_speed_kmh": 45.0, "dist_km": 143.4}
        ],
        "chargers": [
            {
                "charger_id": "CHG-MYS-BID-01",
                "name": "Bidadi Express Plaza 240kW",
                "operator": "Bosch ChargeNet",
                "lat": 12.7995,
                "lon": 77.3880,
                "elevation_m": 782.0,
                "distance_along_route_km": 29.0,
                "detour_km": 0.3,
                "max_power_kw": 240.0,
                "total_stalls": 8,
                "available_stalls": 6,
                "queue_count": 0,
                "estimated_wait_min": 0,
                "status": "ONLINE",
                "price_inr_per_kwh": 19.5
            },
            {
                "charger_id": "CHG-MYS-CHN-02",
                "name": "Channapatna Highway Oasis DC",
                "operator": "Zeon FastCharge",
                "lat": 12.6530,
                "lon": 77.2080,
                "elevation_m": 740.0,
                "distance_along_route_km": 57.0,
                "detour_km": 0.5,
                "max_power_kw": 180.0,
                "total_stalls": 6,
                "available_stalls": 3,
                "queue_count": 0,
                "estimated_wait_min": 0,
                "status": "ONLINE",
                "price_inr_per_kwh": 18.0
            },
            {
                "charger_id": "CHG-MYS-MAD-03",
                "name": "Maddur Tiffany's SuperGrid",
                "operator": "Tata Power EZ / Bosch",
                "lat": 12.5850,
                "lon": 77.0460,
                "elevation_m": 666.0,
                "distance_along_route_km": 79.8,
                "detour_km": 0.4,
                "max_power_kw": 150.0,
                "total_stalls": 4,
                "available_stalls": 1,
                "queue_count": 1,
                "estimated_wait_min": 6,
                "status": "ONLINE",
                "price_inr_per_kwh": 19.0
            },
            {
                "charger_id": "CHG-MYS-MAN-04",
                "name": "Mandya Expressway UltraHub",
                "operator": "Bosch ChargeNet",
                "lat": 12.5240,
                "lon": 76.8965,
                "elevation_m": 678.0,
                "distance_along_route_km": 102.0,
                "detour_km": 0.2,
                "max_power_kw": 240.0,
                "total_stalls": 6,
                "available_stalls": 4,
                "queue_count": 0,
                "estimated_wait_min": 0,
                "status": "ONLINE",
                "price_inr_per_kwh": 20.0
            }
        ]
    },
    "stuttgart_innsbruck": {
        "id": "stuttgart_innsbruck",
        "name": "Stuttgart (Bosch HQ) → Innsbruck Alps",
        "country": "Germany / Austria",
        "region": "Autobahn A8 & Fernpass B179 Alpine Crossing",
        "total_distance_km": 276.0,
        "battery_capacity_kwh": 75.0,
        "vehicle_mass_kg": 2180.0,
        "default_start_soc": 64.0,
        "description": "High-speed German Autobahn A8 climb over the Swabian Jura and a 1,210m Alpine crossing over Fernpass into Innsbruck, Austria.",
        "waypoints": [
            {"name": "Bosch Schillerhöhe (Stuttgart)", "lat": 48.7833, "lon": 9.0833, "elevation_m": 395.0, "curvature_deg": 8.0, "target_speed_kmh": 70.0, "dist_km": 0.0},
            {"name": "Esslingen Neckar Viaduct (A8)", "lat": 48.7120, "lon": 9.3150, "elevation_m": 285.0, "curvature_deg": 6.5, "target_speed_kmh": 115.0, "dist_km": 24.0},
            {"name": "Aichelberg Albaufstieg Climb", "lat": 48.6340, "lon": 9.5680, "elevation_m": 540.0, "curvature_deg": 24.0, "target_speed_kmh": 95.0, "dist_km": 48.5},
            {"name": "Hohenstadt Swabian Alb Plateau", "lat": 48.5450, "lon": 9.6620, "elevation_m": 748.0, "curvature_deg": 19.0, "target_speed_kmh": 110.0, "dist_km": 65.0},
            {"name": "Ulm Danube Valley Crossing", "lat": 48.4011, "lon": 9.9876, "elevation_m": 478.0, "curvature_deg": 10.0, "target_speed_kmh": 120.0, "dist_km": 96.0},
            {"name": "Memmingen Allgäu Junction (A7)", "lat": 47.9838, "lon": 10.1853, "elevation_m": 601.0, "curvature_deg": 8.0, "target_speed_kmh": 118.0, "dist_km": 148.0},
            {"name": "Kempten Alpine Foothills", "lat": 47.7267, "lon": 10.3168, "elevation_m": 698.0, "curvature_deg": 15.0, "target_speed_kmh": 105.0, "dist_km": 182.0},
            {"name": "Füssen / Reutte Border Tunnel", "lat": 47.5400, "lon": 10.7000, "elevation_m": 854.0, "curvature_deg": 28.0, "target_speed_kmh": 80.0, "dist_km": 212.0},
            {"name": "Fernpass Summit Hairpins (B179)", "lat": 47.3625, "lon": 10.8315, "elevation_m": 1210.0, "curvature_deg": 56.0, "target_speed_kmh": 48.0, "dist_km": 234.0},
            {"name": "Nassereith Gurgltal Descent", "lat": 47.3160, "lon": 10.8380, "elevation_m": 838.0, "curvature_deg": 38.0, "target_speed_kmh": 65.0, "dist_km": 246.0},
            {"name": "Telfs Inn Valley (A12)", "lat": 47.3060, "lon": 11.0720, "elevation_m": 612.0, "curvature_deg": 11.0, "target_speed_kmh": 100.0, "dist_km": 258.0},
            {"name": "Innsbruck Goldenes Dachl", "lat": 47.2692, "lon": 11.4041, "elevation_m": 574.0, "curvature_deg": 12.0, "target_speed_kmh": 55.0, "dist_km": 276.0}
        ],
        "chargers": [
            {
                "charger_id": "CHG-EUR-ULM-01",
                "name": "IONITY Ulm Seligweiler A8",
                "operator": "IONITY / Bosch Europe",
                "lat": 48.4450,
                "lon": 10.0210,
                "elevation_m": 530.0,
                "distance_along_route_km": 94.0,
                "detour_km": 0.4,
                "max_power_kw": 350.0,
                "total_stalls": 12,
                "available_stalls": 8,
                "queue_count": 0,
                "estimated_wait_min": 0,
                "status": "ONLINE",
                "price_inr_per_kwh": 45.0
            },
            {
                "charger_id": "CHG-EUR-MEM-02",
                "name": "EnBW HyperHub Memmingen A7",
                "operator": "EnBW / Bosch Charge",
                "lat": 47.9910,
                "lon": 10.1780,
                "elevation_m": 602.0,
                "distance_along_route_km": 149.0,
                "detour_km": 0.3,
                "max_power_kw": 300.0,
                "total_stalls": 10,
                "available_stalls": 6,
                "queue_count": 0,
                "estimated_wait_min": 0,
                "status": "ONLINE",
                "price_inr_per_kwh": 42.0
            },
            {
                "charger_id": "CHG-EUR-FUS-03",
                "name": "Allgäu Gate Füssen 240kW",
                "operator": "Bosch Alpine Grid EU",
                "lat": 47.5680,
                "lon": 10.6890,
                "elevation_m": 820.0,
                "distance_along_route_km": 209.0,
                "detour_km": 0.5,
                "max_power_kw": 240.0,
                "total_stalls": 6,
                "available_stalls": 3,
                "queue_count": 0,
                "estimated_wait_min": 0,
                "status": "ONLINE",
                "price_inr_per_kwh": 44.0
            },
            {
                "charger_id": "CHG-EUR-NAS-04",
                "name": "TIWAG Fernpass Base Nassereith",
                "operator": "IONITY Tyrol",
                "lat": 47.3180,
                "lon": 10.8410,
                "elevation_m": 840.0,
                "distance_along_route_km": 245.0,
                "detour_km": 0.2,
                "max_power_kw": 350.0,
                "total_stalls": 8,
                "available_stalls": 5,
                "queue_count": 0,
                "estimated_wait_min": 0,
                "status": "ONLINE",
                "price_inr_per_kwh": 46.0
            }
        ]
    },
    "sf_tahoe": {
        "id": "sf_tahoe",
        "name": "San Francisco → Lake Tahoe (Sierra Climb)",
        "country": "United States",
        "region": "I-80 East & US-50 Sierra Nevada Echo Summit",
        "total_distance_km": 304.0,
        "battery_capacity_kwh": 75.0,
        "vehicle_mass_kg": 2180.0,
        "default_start_soc": 68.0,
        "description": "From Pacific sea level in San Francisco across the Sacramento Valley and up a 2,250m vertical Sierra Nevada climb to Lake Tahoe.",
        "waypoints": [
            {"name": "San Francisco Bay Bridge", "lat": 37.7983, "lon": -122.3778, "elevation_m": 16.0, "curvature_deg": 9.0, "target_speed_kmh": 80.0, "dist_km": 0.0},
            {"name": "Oakland / Berkeley I-80", "lat": 37.8540, "lon": -122.2980, "elevation_m": 12.0, "curvature_deg": 7.0, "target_speed_kmh": 95.0, "dist_km": 16.0},
            {"name": "Carquinez Strait Bridge", "lat": 38.0615, "lon": -122.2260, "elevation_m": 45.0, "curvature_deg": 11.0, "target_speed_kmh": 102.0, "dist_km": 45.0},
            {"name": "Vacaville Central Valley", "lat": 38.3566, "lon": -121.9877, "elevation_m": 53.0, "curvature_deg": 4.0, "target_speed_kmh": 108.0, "dist_km": 88.0},
            {"name": "Sacramento Capitol Corridor", "lat": 38.5816, "lon": -121.4944, "elevation_m": 9.0, "curvature_deg": 8.0, "target_speed_kmh": 100.0, "dist_km": 142.0},
            {"name": "Folsom Foothills (US-50)", "lat": 38.6530, "lon": -121.1480, "elevation_m": 148.0, "curvature_deg": 12.0, "target_speed_kmh": 98.0, "dist_km": 178.0},
            {"name": "Placerville Gold Country", "lat": 38.7296, "lon": -120.7985, "elevation_m": 569.0, "curvature_deg": 24.0, "target_speed_kmh": 85.0, "dist_km": 214.0},
            {"name": "Pollock Pines Forest Ridge", "lat": 38.7613, "lon": -120.5866, "elevation_m": 1213.0, "curvature_deg": 32.0, "target_speed_kmh": 76.0, "dist_km": 236.0},
            {"name": "Kyburz American River Canyon", "lat": 38.7746, "lon": -120.2960, "elevation_m": 1236.0, "curvature_deg": 44.0, "target_speed_kmh": 65.0, "dist_km": 265.0},
            {"name": "Strawberry Granite Cliff", "lat": 38.7960, "lon": -120.1460, "elevation_m": 1765.0, "curvature_deg": 52.0, "target_speed_kmh": 54.0, "dist_km": 282.0},
            {"name": "Echo Summit Pass (7,382 ft)", "lat": 38.8130, "lon": -120.0300, "elevation_m": 2250.0, "curvature_deg": 58.0, "target_speed_kmh": 45.0, "dist_km": 292.0},
            {"name": "South Lake Tahoe Basin", "lat": 38.9399, "lon": -119.9772, "elevation_m": 1901.0, "curvature_deg": 18.0, "target_speed_kmh": 55.0, "dist_km": 304.0}
        ],
        "chargers": [
            {
                "charger_id": "CHG-USA-VAC-01",
                "name": "Electrify America Vacaville 350kW",
                "operator": "Electrify America",
                "lat": 38.3620,
                "lon": -121.9650,
                "elevation_m": 54.0,
                "distance_along_route_km": 89.0,
                "detour_km": 0.4,
                "max_power_kw": 350.0,
                "total_stalls": 10,
                "available_stalls": 7,
                "queue_count": 0,
                "estimated_wait_min": 0,
                "status": "ONLINE",
                "price_inr_per_kwh": 38.0
            },
            {
                "charger_id": "CHG-USA-SAC-02",
                "name": "Sacramento Metro Supercharger",
                "operator": "Bosch / EVgo US",
                "lat": 38.5790,
                "lon": -121.4820,
                "elevation_m": 12.0,
                "distance_along_route_km": 143.0,
                "detour_km": 0.5,
                "max_power_kw": 250.0,
                "total_stalls": 12,
                "available_stalls": 8,
                "queue_count": 0,
                "estimated_wait_min": 0,
                "status": "ONLINE",
                "price_inr_per_kwh": 36.0
            },
            {
                "charger_id": "CHG-USA-PLC-03",
                "name": "Placerville Sierra Base 240kW",
                "operator": "Rivian Adventure / Bosch",
                "lat": 38.7280,
                "lon": -120.7950,
                "elevation_m": 570.0,
                "distance_along_route_km": 215.0,
                "detour_km": 0.3,
                "max_power_kw": 240.0,
                "total_stalls": 6,
                "available_stalls": 4,
                "queue_count": 0,
                "estimated_wait_min": 0,
                "status": "ONLINE",
                "price_inr_per_kwh": 40.0
            },
            {
                "charger_id": "CHG-USA-POL-04",
                "name": "Pollock Pines Alpine Gate DC",
                "operator": "ChargePoint / Bosch",
                "lat": 38.7625,
                "lon": -120.5840,
                "elevation_m": 1215.0,
                "distance_along_route_km": 237.0,
                "detour_km": 0.2,
                "max_power_kw": 180.0,
                "total_stalls": 4,
                "available_stalls": 3,
                "queue_count": 0,
                "estimated_wait_min": 0,
                "status": "ONLINE",
                "price_inr_per_kwh": 42.0
            }
        ]
    },
    "tokyo_fuji": {
        "id": "tokyo_fuji",
        "name": "Tokyo → Mt. Fuji 5th Station (2,305m)",
        "country": "Japan",
        "region": "Chuo Expressway & Fuji Subaru Line Toll Climb",
        "total_distance_km": 136.5,
        "battery_capacity_kwh": 75.0,
        "vehicle_mass_kg": 2180.0,
        "default_start_soc": 62.0,
        "description": "Leaves central Tokyo via Chuo Expressway and ascends 2,260 vertical meters up the steep Fuji Subaru Line to 2,305m.",
        "waypoints": [
            {"name": "Shibuya / Shinjuku Express Entry", "lat": 35.6895, "lon": 139.6917, "elevation_m": 42.0, "curvature_deg": 10.0, "target_speed_kmh": 65.0, "dist_km": 0.0},
            {"name": "Chofu Musashino Corridor", "lat": 35.6580, "lon": 139.5410, "elevation_m": 48.0, "curvature_deg": 7.0, "target_speed_kmh": 85.0, "dist_km": 18.5},
            {"name": "Hachioji West Junction", "lat": 35.6410, "lon": 139.3160, "elevation_m": 145.0, "curvature_deg": 16.0, "target_speed_kmh": 88.0, "dist_km": 41.0},
            {"name": "Sagamiko Mountain Tunnel", "lat": 35.6180, "lon": 139.1850, "elevation_m": 258.0, "curvature_deg": 24.0, "target_speed_kmh": 82.0, "dist_km": 56.0},
            {"name": "Otsuki Sasago Gorge", "lat": 35.6120, "lon": 138.9410, "elevation_m": 368.0, "curvature_deg": 21.0, "target_speed_kmh": 85.0, "dist_km": 82.0},
            {"name": "Fujiyoshida Highland Gate", "lat": 35.4870, "lon": 138.7980, "elevation_m": 825.0, "curvature_deg": 18.0, "target_speed_kmh": 72.0, "dist_km": 104.0},
            {"name": "Subaru Line Toll Gate (Base)", "lat": 35.4480, "lon": 138.7620, "elevation_m": 1085.0, "curvature_deg": 32.0, "target_speed_kmh": 54.0, "dist_km": 111.5},
            {"name": "Mt. Fuji 2nd Station Hairpin", "lat": 35.4180, "lon": 138.7420, "elevation_m": 1590.0, "curvature_deg": 49.0, "target_speed_kmh": 42.0, "dist_km": 120.0},
            {"name": "Mt. Fuji 4th Station Okuniwa", "lat": 35.3970, "lon": 138.7320, "elevation_m": 2020.0, "curvature_deg": 58.0, "target_speed_kmh": 36.0, "dist_km": 129.0},
            {"name": "Mt. Fuji 5th Station Summit Plaza", "lat": 35.3950, "lon": 138.7328, "elevation_m": 2305.0, "curvature_deg": 45.0, "target_speed_kmh": 30.0, "dist_km": 136.5}
        ],
        "chargers": [
            {
                "charger_id": "CHG-JPN-EXP-01",
                "name": "EXPASA Dangozaka SA SuperHub",
                "operator": "e-Mobility Power / Bosch JP",
                "lat": 35.6190,
                "lon": 139.0680,
                "elevation_m": 295.0,
                "distance_along_route_km": 68.0,
                "detour_km": 0.2,
                "max_power_kw": 180.0,
                "total_stalls": 8,
                "available_stalls": 5,
                "queue_count": 0,
                "estimated_wait_min": 0,
                "status": "ONLINE",
                "price_inr_per_kwh": 32.0
            },
            {
                "charger_id": "CHG-JPN-OTS-02",
                "name": "Otsuki Interchange Rapid DC",
                "operator": "Bosch ChargeNet JP",
                "lat": 35.6090,
                "lon": 138.9380,
                "elevation_m": 370.0,
                "distance_along_route_km": 83.0,
                "detour_km": 0.4,
                "max_power_kw": 240.0,
                "total_stalls": 6,
                "available_stalls": 4,
                "queue_count": 0,
                "estimated_wait_min": 0,
                "status": "ONLINE",
                "price_inr_per_kwh": 34.0
            },
            {
                "charger_id": "CHG-JPN-KAW-03",
                "name": "Kawaguchiko Subaru Base 240kW",
                "operator": "Bosch Alpine Grid JP",
                "lat": 35.4850,
                "lon": 138.7950,
                "elevation_m": 830.0,
                "distance_along_route_km": 105.0,
                "detour_km": 0.3,
                "max_power_kw": 240.0,
                "total_stalls": 6,
                "available_stalls": 3,
                "queue_count": 0,
                "estimated_wait_min": 0,
                "status": "ONLINE",
                "price_inr_per_kwh": 35.0
            }
        ]
    },
    "mumbai_lonavala": {
        "id": "mumbai_lonavala",
        "name": "Mumbai → Lonavala Bhor Ghat (Expressway)",
        "country": "India",
        "region": "Mumbai-Pune Expressway & Western Ghats Escarpment",
        "total_distance_km": 84.5,
        "battery_capacity_kwh": 75.0,
        "vehicle_mass_kg": 2180.0,
        "default_start_soc": 56.0,
        "description": "Arabian Sea coast across Atal Setu / Panvel plains into a sudden 610m vertical climb through the Bhor Ghat tunnels to Lonavala.",
        "waypoints": [
            {"name": "Worli / Atal Setu MTHL Entry", "lat": 18.9986, "lon": 72.8174, "elevation_m": 12.0, "curvature_deg": 8.0, "target_speed_kmh": 75.0, "dist_km": 0.0},
            {"name": "Navi Mumbai / Nerul Corridor", "lat": 19.0330, "lon": 73.0297, "elevation_m": 18.0, "curvature_deg": 6.0, "target_speed_kmh": 88.0, "dist_km": 22.0},
            {"name": "Kalamboli Expressway Zero Point", "lat": 19.0240, "lon": 73.1040, "elevation_m": 22.0, "curvature_deg": 10.0, "target_speed_kmh": 95.0, "dist_km": 32.0},
            {"name": "Khalapur Toll Plaza", "lat": 18.8310, "lon": 73.2850, "elevation_m": 82.0, "curvature_deg": 12.0, "target_speed_kmh": 92.0, "dist_km": 58.0},
            {"name": "Adoshi Tunnel Entry (Lower Ghat)", "lat": 18.7820, "lon": 73.3380, "elevation_m": 215.0, "curvature_deg": 38.0, "target_speed_kmh": 62.0, "dist_km": 68.0},
            {"name": "Khandala Amrutanjan Viaduct", "lat": 18.7640, "lon": 73.3680, "elevation_m": 495.0, "curvature_deg": 54.0, "target_speed_kmh": 48.0, "dist_km": 76.5},
            {"name": "Lonavala Tiger Point Summit Plateau", "lat": 18.7557, "lon": 73.4091, "elevation_m": 625.0, "curvature_deg": 22.0, "target_speed_kmh": 55.0, "dist_km": 84.5}
        ],
        "chargers": [
            {
                "charger_id": "CHG-MUM-PAN-01",
                "name": "Panvel Expressway Entry 180kW",
                "operator": "Tata Power EZ / Bosch",
                "lat": 19.0180,
                "lon": 73.1090,
                "elevation_m": 24.0,
                "distance_along_route_km": 33.0,
                "detour_km": 0.3,
                "max_power_kw": 180.0,
                "total_stalls": 6,
                "available_stalls": 4,
                "queue_count": 0,
                "estimated_wait_min": 0,
                "status": "ONLINE",
                "price_inr_per_kwh": 19.5
            },
            {
                "charger_id": "CHG-MUM-KHL-02",
                "name": "Khalapur Food Mall SuperHub 240kW",
                "operator": "Bosch ChargeNet India",
                "lat": 18.8290,
                "lon": 73.2870,
                "elevation_m": 85.0,
                "distance_along_route_km": 58.5,
                "detour_km": 0.2,
                "max_power_kw": 240.0,
                "total_stalls": 8,
                "available_stalls": 5,
                "queue_count": 0,
                "estimated_wait_min": 0,
                "status": "ONLINE",
                "price_inr_per_kwh": 21.0
            },
            {
                "charger_id": "CHG-MUM-LON-03",
                "name": "Lonavala Ghat Crest UltraDC",
                "operator": "Jio-bp / Bosch Grid",
                "lat": 18.7580,
                "lon": 73.3950,
                "elevation_m": 615.0,
                "distance_along_route_km": 81.5,
                "detour_km": 0.4,
                "max_power_kw": 150.0,
                "total_stalls": 4,
                "available_stalls": 3,
                "queue_count": 0,
                "estimated_wait_min": 0,
                "status": "ONLINE",
                "price_inr_per_kwh": 20.0
            }
        ]
    }
}


# -----------------------------------------------------------------------------
# Spherical Geometry & Bearing Helpers for Global Routing
# -----------------------------------------------------------------------------
def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r_earth = 6371.0
    p1 = math.radians(lat1)
    p2 = math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r_earth * math.atan2(math.sqrt(a), math.sqrt(max(0.0, 1.0 - a)))


def bearing_deg(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dl = math.radians(lon2 - lon1)
    y = math.sin(dl) * math.cos(p2)
    x = math.cos(p1) * math.sin(p2) - math.sin(p1) * math.cos(p2) * math.cos(dl)
    return (math.degrees(math.atan2(y, x)) + 360.0) % 360.0


def angle_diff_deg(b1: float, b2: float) -> float:
    diff = abs(b2 - b1) % 360.0
    return 360.0 - diff if diff > 180.0 else diff


def geocode_place(query: str) -> Tuple[float, float, str, str]:
    """
    Geocodes any global city, landmark, address, or 'lat, lon' string
    using OpenStreetMap Nominatim.
    """
    q = query.strip()
    # Check if raw 'lat, lon' coordinates were entered
    coord_match = re.match(r"^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$", q)
    if coord_match:
        lat_v = float(coord_match.group(1))
        lon_v = float(coord_match.group(2))
        return reverse_geocode_coords(lat_v, lon_v)

    resp = requests.get(
        "https://nominatim.openstreetmap.org/search",
        params={"q": q, "format": "json", "limit": 1, "addressdetails": 1},
        headers=HTTP_HEADERS,
        timeout=6.0,
    )
    resp.raise_for_status()
    results = resp.json()
    if not results:
        raise ValueError(f"Could not find location '{query}' on OpenStreetMap.")

    item = results[0]
    lat = float(item["lat"])
    lon = float(item["lon"])
    addr = item.get("address", {})
    short_name = (
        item.get("name")
        or addr.get("city")
        or addr.get("town")
        or addr.get("village")
        or addr.get("county")
        or item.get("display_name", q).split(",")[0]
    )
    country = addr.get("country", "Global")
    return lat, lon, short_name.strip(), country.strip()


def reverse_geocode_coords(lat: float, lon: float) -> Tuple[float, float, str, str]:
    """Reverse-geocodes map click coordinates into a human-readable location & country."""
    try:
        resp = requests.get(
            "https://nominatim.openstreetmap.org/reverse",
            params={"lat": lat, "lon": lon, "format": "json", "zoom": 10},
            headers=HTTP_HEADERS,
            timeout=4.5,
        )
        if resp.status_code == 200:
            data = resp.json()
            addr = data.get("address", {})
            short_name = (
                addr.get("city")
                or addr.get("town")
                or addr.get("village")
                or addr.get("suburb")
                or addr.get("county")
                or addr.get("state")
                or f"{lat:.3f}, {lon:.3f}"
            )
            country = addr.get("country", "Global")
            return lat, lon, short_name, country
    except Exception:
        pass
    return lat, lon, f"{lat:.3f}°, {lon:.3f}°", "Global"


def fetch_global_elevations(coords: List[Tuple[float, float]]) -> List[float]:
    """
    Fetches real 90m SRTM terrain elevation (meters above sea level)
    for any coordinates worldwide via Open-Meteo Elevation API.
    """
    if not coords:
        return []
    try:
        lats_str = ",".join(f"{c[0]:.5f}" for c in coords)
        lons_str = ",".join(f"{c[1]:.5f}" for c in coords)
        resp = requests.get(
            "https://api.open-meteo.com/v1/elevation",
            params={"latitude": lats_str, "longitude": lons_str},
            timeout=5.0,
        )
        if resp.status_code == 200:
            elevs = resp.json().get("elevation", [])
            if len(elevs) == len(coords):
                return [float(e if e is not None else 250.0) for e in elevs]
    except Exception:
        pass
    # Fallback synthetic terrain profile if offline
    return [round(250.0 + 180.0 * math.sin(i / 3.0), 1) for i in range(len(coords))]


def build_world_route(
    origin_query: Optional[str] = None,
    destination_query: Optional[str] = None,
    origin_coords: Optional[Tuple[float, float]] = None,
    destination_coords: Optional[Tuple[float, float]] = None,
    start_soc: float = 65.0,
) -> Dict[str, Any]:
    """
    Builds a complete real-world route with real road geometry, SRTM elevation profile,
    road curvature degrees, and corridor fast chargers anywhere on Earth.
    """
    if origin_coords is not None:
        o_lat, o_lon, o_name, o_country = reverse_geocode_coords(origin_coords[0], origin_coords[1])
    elif origin_query:
        o_lat, o_lon, o_name, o_country = geocode_place(origin_query)
    else:
        raise ValueError("Origin query or coordinates required.")

    if destination_coords is not None:
        d_lat, d_lon, d_name, d_country = reverse_geocode_coords(destination_coords[0], destination_coords[1])
    elif destination_query:
        d_lat, d_lon, d_name, d_country = geocode_place(destination_query)
    else:
        raise ValueError("Destination query or coordinates required.")

    # 1. Fetch road geometry from OSRM Global Routing Engine
    raw_coords: List[Tuple[float, float]] = []
    total_dist_km = 0.0
    try:
        osrm_url = (
            f"https://router.project-osrm.org/route/v1/driving/"
            f"{o_lon:.5f},{o_lat:.5f};{d_lon:.5f},{d_lat:.5f}"
            f"?overview=full&geometries=geojson"
        )
        osrm_resp = requests.get(osrm_url, headers=HTTP_HEADERS, timeout=6.5)
        if osrm_resp.status_code == 200:
            data = osrm_resp.json()
            routes_list = data.get("routes", [])
            if routes_list:
                best_route = routes_list[0]
                total_dist_km = round(max(1.0, float(best_route["distance"]) / 1000.0), 1)
                geo_coords = best_route["geometry"]["coordinates"]
                raw_coords = [(float(pt[1]), float(pt[0])) for pt in geo_coords]
    except Exception:
        pass

    # Fallback if across oceans or OSRM unavailable
    if len(raw_coords) < 4:
        straight_km = max(2.0, haversine_km(o_lat, o_lon, d_lat, d_lon) * 1.18)
        total_dist_km = round(straight_km, 1)
        raw_coords = [
            (
                o_lat + (i / 24.0) * (d_lat - o_lat),
                o_lon + (i / 24.0) * (d_lon - o_lon),
            )
            for i in range(25)
        ]

    # 2. Sample ~20 waypoints evenly along the road polyline & compute real road curvature
    num_wps = min(22, max(10, len(raw_coords)))
    sampled_indices = [
        int(round(i * (len(raw_coords) - 1) / (num_wps - 1)))
        for i in range(num_wps)
    ]
    sampled_coords = [raw_coords[idx] for idx in sampled_indices]

    # Compute local road curvature from fine-grained OSRM geometry around each sampled waypoint
    curvatures: List[float] = []
    for s_idx in sampled_indices:
        i_prev = max(0, s_idx - 2)
        i_next = min(len(raw_coords) - 1, s_idx + 2)
        if i_prev < s_idx < i_next:
            b1 = bearing_deg(raw_coords[i_prev][0], raw_coords[i_prev][1], raw_coords[s_idx][0], raw_coords[s_idx][1])
            b2 = bearing_deg(raw_coords[s_idx][0], raw_coords[s_idx][1], raw_coords[i_next][0], raw_coords[i_next][1])
            defl = min(65.0, max(4.0, angle_diff_deg(b1, b2) * 1.35))
        else:
            defl = 8.0
        curvatures.append(round(defl, 1))

    # 3. Fetch real 90m SRTM terrain elevation from Open-Meteo Elevation API
    elevations = fetch_global_elevations(sampled_coords)

    # 4. Build waypoints list with cumulative distance, elevation, curvature, and target speeds
    waypoints: List[Dict[str, Any]] = []
    cum_raw = [0.0]
    for i in range(1, len(sampled_coords)):
        seg_d = haversine_km(
            sampled_coords[i - 1][0],
            sampled_coords[i - 1][1],
            sampled_coords[i][0],
            sampled_coords[i][1],
        )
        cum_raw.append(cum_raw[-1] + max(0.05, seg_d))

    raw_total = max(0.1, cum_raw[-1])
    for i, (lat_v, lon_v) in enumerate(sampled_coords):
        dist_km = round((cum_raw[i] / raw_total) * total_dist_km, 2)
        elev_m = round(elevations[i], 1)
        curv_d = curvatures[i]
        # Target speed adapts to road curvature & urban endpoints
        if i == 0 or i == len(sampled_coords) - 1:
            spd = 50.0
        else:
            spd = round(max(36.0, min(110.0, 102.0 - curv_d * 0.95)), 1)

        if i == 0:
            wp_name = f"{o_name} (Origin)"
        elif i == len(sampled_coords) - 1:
            wp_name = f"{d_name} (Destination)"
        else:
            pct = int(round((i / (len(sampled_coords) - 1)) * 100))
            wp_name = f"{o_name}→{d_name} Sector {pct}% ({elev_m:.0f}m)"

        waypoints.append({
            "name": wp_name,
            "lat": round(lat_v, 6),
            "lon": round(lon_v, 6),
            "elevation_m": elev_m,
            "curvature_deg": curv_d,
            "target_speed_kmh": spd,
            "dist_km": dist_km,
        })

    # 5. Synthesize 4 corridor DC Fast-Charging hubs along the actual route geometry
    charger_fractions = [0.22, 0.46, 0.68, 0.86]
    power_options = [180.0, 240.0, 350.0, 240.0]
    stalls_options = [6, 8, 10, 6]
    chargers: List[Dict[str, Any]] = []

    country_label = o_country if o_country == d_country else f"{o_country} / {d_country}"

    for c_idx, frac in enumerate(charger_fractions):
        wp_i = min(len(waypoints) - 2, max(1, int(round(frac * (len(waypoints) - 1)))))
        wp_ref = waypoints[wp_i]
        chargers.append({
            "charger_id": f"CHG-GLB-{int(time.time()) % 10000}-{c_idx + 1}",
            "name": f"Bosch GlobalGrid {o_name[:10]}–{d_name[:10]} Hub #{c_idx + 1}",
            "operator": f"Bosch ChargeNet ({country_label})",
            "lat": round(wp_ref["lat"] + 0.0012, 6),
            "lon": round(wp_ref["lon"] + 0.0012, 6),
            "elevation_m": wp_ref["elevation_m"],
            "distance_along_route_km": wp_ref["dist_km"],
            "detour_km": round(0.2 + 0.1 * c_idx, 1),
            "max_power_kw": power_options[c_idx],
            "total_stalls": stalls_options[c_idx],
            "available_stalls": max(2, stalls_options[c_idx] - 2),
            "queue_count": 0,
            "estimated_wait_min": 0,
            "status": "ONLINE",
            "price_inr_per_kwh": 22.0,
        })

    slug = re.sub(r"[^a-z0-9]+", "_", f"world_{o_name}_{d_name}".lower()).strip("_")[:36]
    min_e = min(elevations)
    max_e = max(elevations)

    route_obj: Dict[str, Any] = {
        "id": slug,
        "name": f"{o_name} → {d_name}",
        "country": country_label,
        "region": f"Global SRTM Corridor ({min_e:.0f}m – {max_e:.0f}m)",
        "total_distance_km": total_dist_km,
        "battery_capacity_kwh": 75.0,
        "vehicle_mass_kg": 2180.0,
        "default_start_soc": start_soc,
        "description": (
            f"Live worldwide route from {o_name} to {d_name} ({total_dist_km} km, "
            f"elevation profile {min_e:.0f}m to {max_e:.0f}m via OSRM + Open-Meteo 90m SRTM DEM)."
        ),
        "waypoints": waypoints,
        "chargers": chargers,
    }

    ROUTES[slug] = route_obj
    return route_obj


def interpolate_route_points(route_id: str, num_steps: int = 120) -> List[Dict[str, Any]]:
    """
    Interpolates waypoints into dense 1.5s telemetry ticks along any route worldwide
    with realistic elevation gradients and road curvature profiles.
    """
    route = ROUTES.get(route_id, ROUTES["nandi_hills"])
    wps = route["waypoints"]
    total_dist = max(0.5, float(route["total_distance_km"]))
    dense_points: List[Dict[str, Any]] = []

    for step in range(num_steps + 1):
        target_dist = (step / num_steps) * total_dist
        seg_idx = 0
        for i in range(len(wps) - 1):
            if wps[i]["dist_km"] <= target_dist <= wps[i + 1]["dist_km"]:
                seg_idx = i
                break
        else:
            seg_idx = max(0, len(wps) - 2)

        w0 = wps[seg_idx]
        w1 = wps[min(len(wps) - 1, seg_idx + 1)]
        seg_len = max(0.001, w1["dist_km"] - w0["dist_km"])
        t = max(0.0, min(1.0, (target_dist - w0["dist_km"]) / seg_len))

        lat = w0["lat"] + t * (w1["lat"] - w0["lat"])
        lon = w0["lon"] + t * (w1["lon"] - w0["lon"])
        elev = w0["elevation_m"] + t * (w1["elevation_m"] - w0["elevation_m"])
        curv = w0["curvature_deg"] + t * (w1["curvature_deg"] - w0["curvature_deg"])
        spd = w0["target_speed_kmh"] + t * (w1["target_speed_kmh"] - w0["target_speed_kmh"])
        grade_pct = ((w1["elevation_m"] - w0["elevation_m"]) / (seg_len * 1000.0)) * 100.0

        dense_points.append({
            "step_index": step,
            "segment_name": w1["name"] if t > 0.5 else w0["name"],
            "lat": round(lat, 6),
            "lon": round(lon, 6),
            "elevation_m": round(elev, 1),
            "curvature_deg": round(curv, 1),
            "base_speed_kmh": round(spd, 1),
            "grade_pct": round(grade_pct, 2),
            "distance_km": round(target_dist, 2),
            "remaining_distance_km": round(max(0.0, total_dist - target_dist), 2)
        })

    return dense_points
