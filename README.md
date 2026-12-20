# VayuGuard — Unified Indian Winter Smog & Fog Safety Platform

**Built for Bharat Builds AWS Winter Hacks (December 2026)**  
Live API Base URL: `https://sibwallpm8.execute-api.ap-south-1.amazonaws.com`  
Frontend Deployment: AWS Amplify (`ap-south-1`)

---

## Problem Statement

Every winter across North, West, and Central India, two compounding atmospheric hazards affect millions of daily commuters and families simultaneously:

1. **Urban Winter Smog:** Temperature inversions trap PM2.5, PM10, and gases near ground level. Standard AQI apps show a single raw number for an entire city without breaking it down by neighborhood or translating it into actionable guidance for sensitive groups (e.g., asthma patients, children, and seniors).
2. **Dense Highway Fog:** Radiative fog drops visibility to dangerous levels on major expressways (Yamuna Expressway, NH48, NE1, NH27). Drivers lack a simple, corridor-level view of *where* fog is densest and *when* the safest departure window is over the next few hours.

**VayuGuard** brings both into one lightweight, serverless web application powered by **AWS Lambda**, **Amazon API Gateway**, **Amazon DynamoDB**, and **AWS Amplify**.

---

## Key Features

### 1. City Mode (AQI & Personalized Health Triage)
* **12 Indian Cities Across Diverse Geographies:** Delhi, Dehradun, Shimla, Srinagar, Ahmedabad, Surat, Mumbai, Jaipur, Kolkata, Guwahati, Bhopal, and Chennai.
* **Interactive Zone Map (Leaflet + OpenStreetMap):** Color-coded markers across local city zones with popups showing zone-level AQI, tier, and PM2.5 readings.
* **Deterministic CPCB-Style Tiering:** Classifies air quality into clear severity tiers (`Good`, `Satisfactory`, `Moderate`, `Poor`, `Very Poor`, `Severe`) and identifies the dominant pollutant.
* **Profile-Based Advisories & Symptom Triage:** Switch between **General**, **Asthma / Respiratory**, and **Child / Senior** profiles for tailored prevention steps, mild symptom guidance, and emergency red-flag warnings.

### 2. Highway Mode (Corridor Fog Risk & Departure Planner)
* **5 High-Fog Indian Corridors:**
  * Delhi – Agra (Yamuna Expressway)
  * Delhi – Jaipur (NH48)
  * Ahmedabad – Vadodara (NE1)
  * Lucknow – Kanpur (NH27)
  * Surat – Mumbai (NH48)
* **3-Hour Departure Window Comparison:** Evaluates `Leave Now`, `+1 hr`, `+2 hrs`, and `+3 hrs` (in IST) across 5–6 waypoints per corridor.
* **Transparent Fog Risk Scoring:** Uses temperature-to-dew-point spread (`spread_c`), visibility (`visibility_m`), and wind speed (`wind_kmh`) to score each checkpoint (`Clear`, `Low`, `Moderate`, `Severe`).
* **Recommended Window & Safety Checklist:** Highlights the lowest-risk departure slot alongside practical low-visibility highway driving guidelines.

---

## AWS Serverless Architecture

VayuGuard runs 100% on AWS serverless infrastructure in **`ap-south-1` (Asia Pacific – Mumbai)**:

| AWS Service | Role in VayuGuard |
|---|---|
| **AWS Amplify** | Hosts and serves the React + Vite frontend globally over HTTPS |
| **Amazon API Gateway (HTTP API)** | Exposes public HTTPS routes (`GET /aqi`, `GET /fog`) with CORS enabled (`$default` stage, auto-deploy) |
| **AWS Lambda (`getCityAQI`)** | Python 3.13 function fetching live air quality data, computing zone-level AQI & health advisories |
| **AWS Lambda (`analyzeHighwayFog`)** | Python 3.13 function scoring highway waypoints across 4 IST departure slots |
| **Amazon DynamoDB (`VayuGuardCache`)** | Caches API payloads with a **30-minute TTL (`expires_at`)** to reduce latency and external API load |
| **AWS IAM (`VayuGuardLambdaRole`)** | Least-privilege execution role granting Lambdas access to DynamoDB and CloudWatch Logs |

### Request Flow
1. The React frontend hosted on **AWS Amplify** sends a `GET` request to **Amazon API Gateway** (`/aqi` or `/fog`).
2. API Gateway invokes the corresponding **AWS Lambda** function.
3. Lambda checks **DynamoDB (`VayuGuardCache`)** first:
   * **Cache Hit:** Immediately returns the cached payload (`"cached": true`).
   * **Cache Miss:** Calls the **Open-Meteo API** (`air-quality-api` or `forecast` API), runs deterministic scoring logic, writes the result to DynamoDB with a 30-minute TTL, and returns the live payload (`"cached": false`).

---

## API Endpoints

### `GET /aqi?city={city_id}&profile={profile_id}`
* **Supported `city` values:** `delhi`, `dehradun`, `shimla`, `srinagar`, `ahmedabad`, `surat`, `mumbai`, `jaipur`, `kolkata`, `guwahati`, `bhopal`, `chennai`
* **Supported `profile` values:** `general`, `asthma`, `child_senior`
* **Returns:** City center coordinates, zone-by-zone AQI array, summary tier, dominant pollutant, tailored advisory, symptom triage, cache status, and source attribution.

### `GET /fog?corridor={corridor_id}`
* **Supported `corridor` values:** `delhi-agra`, `delhi-jaipur`, `ahmedabad-vadodara`, `lucknow-kanpur`, `surat-mumbai`
* **Returns:** Corridor metadata, recommended departure window, 4 IST time-slot evaluations with per-checkpoint visibility/spread/wind/risk scores, safety checklist, cache status, and source attribution.

---

## Tech Stack

* **Frontend:** React, Vite, Leaflet, React-Leaflet, OpenStreetMap tiles
* **Backend:** Python 3.13, `boto3`, `urllib` (zero external Python dependencies)
* **Cloud:** AWS Lambda, Amazon API Gateway (HTTP API), Amazon DynamoDB, AWS IAM, AWS Amplify
* **Data Source:** [Open-Meteo API](https://open-meteo.com/) (Weather & Air Quality — CC BY 4.0)

---

## Local Development

```bash
npm install
npm run dev