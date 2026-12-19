# EcoCollect synthetic dataset

> **SYNTHETIC / SIMULATED DATA.** Every value in `waste_bins.csv` is invented for an
> academic demonstration. No real sensors, real locations or real people are represented.
> Coordinates are abstract kilometres on a 10 km × 10 km simulated grid with the depot at (0, 0).

| Column | Meaning | Source |
|---|---|---|
| `bin_id`, `location_name`, `x`, `y`, `fill_level`, `capacity_litres`, `odor_risk` | Values from the assignment brief | Assignment specification |
| `location_type` | Category used to look up location sensitivity | Deterministic default (see below) |
| `waste_type` | GENERAL, ORGANIC, PAPER, MIXED or RECYCLABLE | Deterministic default |
| `hours_since_collection` | Hours between the last simulated collection and the simulation epoch (2026-01-05 08:00) | Deterministic default |
| `fill_rate_per_hour` | Percentage points of fill added per simulated hour by **Advance Time** | Deterministic default |
| `odor_rate_per_hour` | Percentage points of odor risk added per simulated hour | Deterministic default |
| `sensor_status` | ONLINE or FAULTY (simulated sensor health) | Deterministic default |

## Location sensitivity look-up (0–100)

| Location type | Sensitivity | Note |
|---|---:|---|
| HOSPITAL | 100 | Ordinary municipal waste around a hospital – **not** clinical/hazardous waste |
| SCHOOL | 90 | Assignment value |
| MARKET | 85 | Assignment value |
| RAILWAY_STATION | 75 | Assignment value |
| BUS_STATION | 75 | Assumption: treated like a railway station (transport hub) |
| CIVIC (Town Hall) | 70 | Assumption: public office with moderate footfall |
| COMMERCIAL (Shopping Complex) | 70 | Assumption: busy commercial area |
| RESIDENTIAL | 60 | Assignment value |
| PARK | 50 | Assignment value |
