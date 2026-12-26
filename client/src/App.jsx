import { useState } from "react";
import { CircleMarker, MapContainer, TileLayer, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";

function ClickHandler({ onPick }) {
  useMapEvents({
    click: (e) => onPick(e.latlng),
  });
  return null;
}

export default function App() {
  const [point, setPoint] = useState(null);

  return (
    <main>
      <h1>Wildfire Cause Predictor</h1>
      <p>
        {point
          ? `Selected: ${point.lat.toFixed(3)}, ${point.lng.toFixed(3)}`
          : "Click the map to choose a fire location."}
      </p>

      <MapContainer center={[39.5, -98.35]} zoom={4} style={{ height: "70vh" }}>
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler onPick={setPoint} />
        {point && <CircleMarker center={point} radius={9} color="#d9480f" />}
      </MapContainer>
    </main>
  );
}