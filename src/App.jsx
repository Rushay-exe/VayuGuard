import { useEffect, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from "react-leaflet";

const API_BASE = "https://sibwallpm8.execute-api.ap-south-1.amazonaws.com";

const CITIES = [
  ["delhi", "Delhi (North Plains)"],
  ["dehradun", "Dehradun (Himalayan Valley)"],
  ["shimla", "Shimla (Mountains)"],
  ["srinagar", "Srinagar (Cold Valley)"],
  ["ahmedabad", "Ahmedabad (Semi-Arid)"],
  ["surat", "Surat (Coastal Industrial)"],
  ["mumbai", "Mumbai (Coastal Metro)"],
  ["jaipur", "Jaipur (Desert Edge)"],
  ["kolkata", "Kolkata (Eastern Delta)"],
  ["guwahati", "Guwahati (Northeast Valley)"],
  ["bhopal", "Bhopal (Central Plateau)"],
  ["chennai", "Chennai (South Coastal)"]
];

const CORRIDORS = [
  ["delhi-agra", "Delhi – Agra (Yamuna Expressway)"],
  ["delhi-jaipur", "Delhi – Jaipur (NH48)"],
  ["ahmedabad-vadodara", "Ahmedabad – Vadodara (NE1)"],
  ["lucknow-kanpur", "Lucknow – Kanpur (NH27)"],
  ["surat-mumbai", "Surat – Mumbai (NH48)"]
];

const PROFILES = [
  ["general", "General"],
  ["asthma", "Asthma / Respiratory"],
  ["child_senior", "Child / Senior"]
];

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, 11);
  }, [center, map]);
  return null;
}

export default function App() {
  const [mode, setMode] = useState("city");
  const [city, setCity] = useState("delhi");
  const [profile, setProfile] = useState("general");
  const [aqiData, setAqiData] = useState(null);
  const [corridor, setCorridor] = useState("delhi-agra");
  const [fogData, setFogData] = useState(null);
  const [selectedWindowIdx, setSelectedWindowIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (mode !== "city") return;
    setLoading(true);
    setError("");
    fetch(`${API_BASE}/aqi?city=${city}&profile=${profile}`)
      .then((r) => {
        if (!r.ok) throw new Error("Failed to fetch AQI data");
        return r.json();
      })
      .then((data) => setAqiData(data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [mode, city, profile]);

  useEffect(() => {
    if (mode !== "highway") return;
    setLoading(true);
    setError("");
    fetch(`${API_BASE}/fog?corridor=${corridor}`)
      .then((r) => {
        if (!r.ok) throw new Error("Failed to fetch fog data");
        return r.json();
      })
      .then((data) => {
        setFogData(data);
        setSelectedWindowIdx(0);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [mode, corridor]);

  return (
    <div className="app">
      <header>
        <div className="brand">
          <h1>VayuGuard</h1>
          <p>Unified Indian Winter Smog & Fog Safety Platform</p>
        </div>
        <div className="tabs">
          <button
            className={`tab ${mode === "city" ? "active" : ""}`}
            onClick={() => setMode("city")}
          >
            City Mode (AQI)
          </button>
          <button
            className={`tab ${mode === "highway" ? "active" : ""}`}
            onClick={() => setMode("highway")}
          >
            Highway Mode (Fog)
          </button>
        </div>
      </header>

      {error && (
        <div className="card" style={{ borderColor: "#ef4444", marginBottom: 12 }}>
          Error: {error}
        </div>
      )}

      {mode === "city" && (
        <div>
          <div className="controls">
            <select value={city} onChange={(e) => setCity(e.target.value)}>
              {CITIES.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
            <div className="pill-group">
              {PROFILES.map(([id, label]) => (
                <button
                  key={id}
                  className={`pill ${profile === id ? "active" : ""}`}
                  onClick={() => setProfile(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            {loading && <span className="muted">Loading live data...</span>}
          </div>

          {aqiData && (
            <div className="grid">
              <div className="card">
                <div className="map-box">
                  <MapContainer
                    center={aqiData.center}
                    zoom={11}
                    style={{ height: "100%", width: "100%" }}
                  >
                    <RecenterMap center={aqiData.center} />
                    <TileLayer
                      attribution="&copy; OpenStreetMap contributors"
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    {aqiData.zones.map((z) => (
                      <CircleMarker
                        key={z.name}
                        center={[z.lat, z.lon]}
                        radius={14}
                        pathOptions={{
                          color: z.color,
                          fillColor: z.color,
                          fillOpacity: 0.7
                        }}
                      >
                        <Popup>
                          <strong>{z.name}</strong>
                          <br />
                          AQI: {z.aqi} ({z.tier})
                          <br />
                          {z.pollutants && <>PM2.5: {z.pollutants.pm2_5} µg/m³</>}
                        </Popup>
                      </CircleMarker>
                    ))}
                  </MapContainer>
                </div>
                <p className="muted" style={{ marginTop: 8 }}>
                  {aqiData.source_attribution} •{" "}
                  {aqiData.cached ? "DynamoDB Cache Hit" : "Live Open-Meteo Fetch"}
                </p>
              </div>

              <div className="card">
                <div
                  className="aqi-badge"
                  style={{ background: aqiData.summary_tier.color }}
                >
                  <span>AQI {aqiData.avg_aqi}</span>
                  <span>• {aqiData.summary_tier.tier}</span>
                </div>
                <p style={{ fontSize: "0.95rem", marginBottom: 8 }}>
                  <strong>Dominant Pollutant:</strong> {aqiData.dominant_pollutant}
                </p>
                <p style={{ fontSize: "0.9rem", lineHeight: 1.5, marginBottom: 10 }}>
                  {aqiData.advisory}
                </p>
                <div className="section-title">Insight</div>
                <p className="muted" style={{ lineHeight: 1.5 }}>
                  {aqiData.ai_explanation}
                </p>

                <div className="section-title">Prevention</div>
                <ul>
                  {aqiData.triage.prevention.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>

                <div className="section-title">Symptom Triage</div>
                <p className="muted" style={{ marginBottom: 4 }}>
                  <strong>Mild:</strong> {aqiData.triage.mild_symptoms}
                </p>
                <p className="muted" style={{ color: "#fca5a5" }}>
                  <strong>Red Flags:</strong> {aqiData.triage.red_flags}
                </p>
                <p className="muted" style={{ marginTop: 6, fontStyle: "italic" }}>
                  {aqiData.triage.disclaimer}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {mode === "highway" && (
        <div>
          <div className="controls">
            <select value={corridor} onChange={(e) => setCorridor(e.target.value)}>
              {CORRIDORS.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
            {loading && <span className="muted">Analyzing corridor fog...</span>}
          </div>

          {fogData && (
            <div className="card">
              <h2 style={{ fontSize: "1.15rem", marginBottom: 6 }}>
                {fogData.corridor_name}
              </h2>
              <p style={{ color: "#38bdf8", fontWeight: 600, marginBottom: 10 }}>
                {fogData.recommendation}
              </p>

              <div className="strip">
                {fogData.windows.map((w, i) => (
                  <div
                    key={w.id}
                    className={`slot-card ${selectedWindowIdx === i ? "active" : ""}`}
                    onClick={() => setSelectedWindowIdx(i)}
                  >
                    <div style={{ fontWeight: 700 }}>{w.label}</div>
                    <div className="muted">{w.hour_ist}</div>
                    <div style={{ marginTop: 6, fontSize: "0.85rem" }}>
                      Risk Score: {w.total_risk_score}
                    </div>
                  </div>
                ))}
              </div>

              <div className="section-title" style={{ marginTop: 16 }}>
                Checkpoints — {fogData.windows[selectedWindowIdx].label} (
                {fogData.windows[selectedWindowIdx].hour_ist})
              </div>
              {fogData.windows[selectedWindowIdx].checkpoints.map((cp) => (
                <div className="checkpoint" key={cp.name}>
                  <div>
                    <strong>{cp.name}</strong>
                    <div className="muted">
                      Vis: {cp.visibility_m} m • Spread: {cp.spread_c}°C • Wind:{" "}
                      {cp.wind_kmh} km/h
                    </div>
                  </div>
                  <span className="tag" style={{ background: cp.color }}>
                    {cp.risk}
                  </span>
                </div>
              ))}

              <div className="section-title">Fog Driving Checklist</div>
              <ul>
                {fogData.checklist.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p className="muted" style={{ marginTop: 8 }}>
                {fogData.source_attribution} •{" "}
                {fogData.cached ? "DynamoDB Cache Hit" : "Live Open-Meteo Fetch"}
              </p>
            </div>
          )}
        </div>
      )}

      <footer>
        Built for Bharat Builds AWS Winter Hacks • Serverless on AWS Lambda, API
        Gateway & DynamoDB
      </footer>
    </div>
  );
}