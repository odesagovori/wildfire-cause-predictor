import { useState } from "react";
import { CircleMarker, MapContainer, TileLayer, useMapEvents } from "react-leaflet";
import { geoContains } from "d3-geo";
import { feature } from "topojson-client";
import usAtlas from "us-atlas/states-10m.json";
import "leaflet/dist/leaflet.css";

const states = feature(usAtlas, usAtlas.objects.states).features;

const CODES = Object.fromEntries(
  ("Alabama:AL,Alaska:AK,Arizona:AZ,Arkansas:AR,California:CA,Colorado:CO," +
    "Connecticut:CT,Delaware:DE,District of Columbia:DC,Florida:FL,Georgia:GA," +
    "Hawaii:HI,Idaho:ID,Illinois:IL,Indiana:IN,Iowa:IA,Kansas:KS,Kentucky:KY," +
    "Louisiana:LA,Maine:ME,Maryland:MD,Massachusetts:MA,Michigan:MI,Minnesota:MN," +
    "Mississippi:MS,Missouri:MO,Montana:MT,Nebraska:NE,Nevada:NV,New Hampshire:NH," +
    "New Jersey:NJ,New Mexico:NM,New York:NY,North Carolina:NC,North Dakota:ND," +
    "Ohio:OH,Oklahoma:OK,Oregon:OR,Pennsylvania:PA,Puerto Rico:PR,Rhode Island:RI," +
    "South Carolina:SC,South Dakota:SD,Tennessee:TN,Texas:TX,Utah:UT,Vermont:VT," +
    "Virginia:VA,Washington:WA,West Virginia:WV,Wisconsin:WI,Wyoming:WY")
    .split(",")
    .map((pair) => pair.split(":"))
);

function ClickHandler({ onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng) });
  return null;
}

export default function App() {
  const [point, setPoint] = useState(null);
  const [date, setDate] = useState("2015-07-18");
  const [hour, setHour] = useState("");
  const [causes, setCauses] = useState([]);
  const [message, setMessage] = useState("Click the map to choose a fire location.");

  function pick(latlng) {
    setPoint(latlng);
    setCauses([]);
    setMessage("Location selected.");
  }

  async function predict() {
    const found = states.find((s) => geoContains(s, [point.lng, point.lat]));
    const state = found && CODES[found.properties.name];
    setCauses([]);
    if (!state) return setMessage("Please choose a point inside the US.");

    try {
      const res = await fetch("/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          latitude: point.lat,
          longitude: point.lng,
          state,
          date,
          hour: hour === "" ? null : Number(hour),
        }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setCauses(data.causes);
      setMessage(`Likely causes for a fire in ${found.properties.name}:`);
    } catch {
      setMessage("Couldn't get a prediction. Is the API running?");
    }
  }

  return (
    <main>
      <h1>Wildfire Cause Predictor</h1>

      <MapContainer center={[39.5, -98.35]} zoom={4} style={{ height: "55vh" }}>
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler onPick={pick} />
        {point && <CircleMarker center={point} radius={9} color="#d9480f" />}
      </MapContainer>

      <p>
        <label>
          Date <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>{" "}
        <label>
          Hour{" "}
          <select value={hour} onChange={(e) => setHour(e.target.value)}>
            <option value="">Unknown</option>
            {Array.from({ length: 24 }, (_, h) => (
              <option key={h} value={h}>{h}:00</option>
            ))}
          </select>
        </label>{" "}
        <button onClick={predict} disabled={!point || !date}>Predict</button>
      </p>

      <p>{message}</p>
      <ul>
        {causes.map((c) => (
          <li key={c.cause}>
            {c.cause}: {(c.probability * 100).toFixed(1)}%
          </li>
        ))}
      </ul>
    </main>
  );
}