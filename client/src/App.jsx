import { useRef, useState } from "react";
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
  useMapEvents({ click: (e) => onPick(e.latlng.wrap()) });
  return null;
}

export default function App() {
  const [point, setPoint] = useState(null);
  const [date, setDate] = useState("2015-07-18");
  const [hour, setHour] = useState("");
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const request = useRef(0); // lets us ignore outdated answers

  function reset() {
    request.current += 1;
    setReport(null);
    setError("");
    setLoading(false);
  }

  async function predict() {
    reset();
    const id = request.current;
    const found = states.find((s) => geoContains(s, [point.lng, point.lat]));
    const state = found && CODES[found.properties.name];
    if (!state) return setError("That spot is outside the US. Pick a point on land inside it.");

    setLoading(true);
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
      const { causes } = await res.json();
      if (id !== request.current) return;
      setReport({ causes, place: found.properties.name });
    } catch {
      if (id !== request.current) return;
      setError("No answer from the station. Check that the API is running, then try again.");
    }
    setLoading(false);
  }

  const h = hour === "" ? null : Number(hour);
  const night = h !== null && (h < 6 || h >= 20);
  const golden = h !== null && !night && (h < 9 || h >= 17);
  const light = night ? "bg-indigo-400/50" : golden ? "bg-orange-300/40" : "bg-transparent";
  const day = new Date(date + "T12:00");

  return (
    <div className="desk min-h-screen p-4 font-body text-stone-800 md:p-8">
      <div className={`pointer-events-none fixed inset-0 z-20 mix-blend-multiply transition-colors duration-1000 ${light}`} />
      <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1.7fr_1fr]">
        <main className="space-y-8">
          <section className="relative -rotate-[0.6deg] rounded-[2rem] bg-[#f4e8cc] p-4 shadow-2xl">
            <span className="tape -left-6 -top-3 -rotate-45" />
            <span className="tape -right-6 -top-3 rotate-45" />
            <h1 className="mb-3 text-center font-hand text-4xl md:text-6xl">Wildfire Cause Predictor</h1>
            <div className="relative isolate overflow-hidden rounded-3xl">
              <MapContainer className="h-[55vh] min-h-80 w-full [&_.leaflet-tile-pane]:sepia-[.55]" center={[39.5, -98.35]} zoom={4}>
                <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <ClickHandler onPick={(p) => { reset(); setPoint(p); }} />
                {point && <CircleMarker center={point} radius={14} pathOptions={{ color: "#b91c1c", weight: 6, fillColor: "#fbbf24", fillOpacity: 1 }} />}
              </MapContainer>
            </div>
          </section>

          <div className="grid items-end gap-6 sm:grid-cols-3">
            <label className="block rotate-2 overflow-hidden rounded-3xl bg-white text-center shadow-xl">
              <span className="block bg-red-700 py-2 text-lg font-bold text-white">
                {date ? day.toLocaleDateString("en-US", { month: "long" }) : "Date"}
              </span>
              <span className="block font-hand text-7xl leading-tight">{date ? day.getDate() : "?"}</span>
              <input type="date" value={date} onChange={(e) => { reset(); setDate(e.target.value); }} className="mb-3 rounded-full bg-stone-100 px-3 py-1" />
            </label>

            <div className="text-center">
              <div className={`relative mx-auto size-40 rounded-full border-[10px] border-[#c99a52] shadow-xl transition-colors duration-700 ${night ? "bg-indigo-900" : golden ? "bg-orange-300" : "bg-sky-300"}`}>
                <div className="absolute inset-0 transition-transform duration-700" style={{ transform: `rotate(${((h ?? 12) - 12) * 15}deg)` }}>
                  <span className={`absolute left-1/2 top-2 size-9 -translate-x-1/2 rounded-full ${night ? "bg-slate-100" : "bg-yellow-300 shadow-[0_0_24px_8px_#fde047]"}`} />
                </div>
                <span className="absolute inset-0 m-auto h-fit w-fit rounded-full bg-amber-50 px-3 py-1 font-bold">
                  {h === null ? "Any hour" : `${h}:00`}
                </span>
              </div>
              <input type="range" min="-1" max="23" value={h ?? -1} aria-label="Hour of discovery"
                onChange={(e) => { reset(); setHour(e.target.value === "-1" ? "" : e.target.value); }}
                className="mt-3 w-full accent-orange-500" />
            </div>

            <div className="relative mx-auto mt-14 w-40 -rotate-3 rounded-[2.5rem] bg-stone-800 p-4 shadow-2xl">
              <span className="absolute -top-14 right-7 h-16 w-4 rounded-full bg-stone-900" />
              <span className={`mx-auto mb-3 block size-3 rounded-full ${loading ? "animate-ping bg-green-400" : "bg-red-500"}`} />
              <div className="mb-4 space-y-2">
                {[0, 1, 2, 3].map((i) => <span key={i} className="block h-2 rounded-full bg-stone-600" />)}
              </div>
              <button onClick={predict} disabled={!point || !date || loading}
                className="mx-auto block size-24 cursor-pointer rounded-full bg-orange-500 font-bold text-white shadow-[0_8px_0_#9a3412] transition active:translate-y-2 active:shadow-none disabled:cursor-default disabled:opacity-50">
                {loading ? "Over…" : "Radio it in"}
              </button>
            </div>
          </div>
        </main>

        <div className="space-y-8">
          <aside aria-live="polite" className="relative mt-4 rotate-1 rounded-[2rem] bg-[#b07a48] p-4 pt-8 shadow-2xl">
            <span className="absolute -top-4 left-1/2 h-10 w-36 -translate-x-1/2 rounded-2xl bg-slate-300 shadow-md" />
            <div className="paper min-h-96 rounded-2xl p-5 font-report">
              <h2 className="text-center text-xl font-bold">Lookout report</h2>
              {error && <p className="mt-4 font-bold text-red-800">{error}</p>}
              {!report && !error && (
                <p className="mt-4">
                  {loading ? "Listening for the reply…" : point ? "Smoke marked. Set the date and hour, then radio it in." : "All quiet. Click the map where you see smoke."}
                </p>
              )}
              {report && (
                <>
                  <p className="mt-4">Smoke reported in {report.place}.</p>
                  <p className="mx-auto my-4 w-fit -rotate-3 rounded-2xl border-4 border-red-700 px-4 py-2 text-center text-xl font-bold text-red-700">
                    Likely: {report.causes[0].cause}
                  </p>
                  <ul className="space-y-2">
                    {report.causes.map((c) => (
                      <li key={c.cause}>
                        <div className="flex justify-between text-sm">
                          <span>{c.cause}</span>
                          <span>{(c.probability * 100).toFixed(1)}%</span>
                        </div>
                        <div className="h-3 rounded-full bg-stone-900/10">
                          <div className="animate-grow h-full rounded-full bg-orange-600" style={{ width: `${c.probability * 100}%` }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </aside>

          <div className="flex items-start gap-10">
            <div className="flex-1 -rotate-2 rounded-2xl bg-yellow-200 p-4 font-hand text-2xl leading-7 shadow-xl">
              Note to self: an estimate, not proof. 54.8% right on 2014–2015 fires (baseline 48.5%). Identified causes only, learned from 1992–2011.
            </div>
            <div aria-hidden="true" className="relative mr-6 mt-4 size-28 shrink-0 rounded-full border-[12px] border-emerald-700 bg-[#4a2a17] shadow-2xl">
              <span className="absolute -right-9 top-7 h-8 w-8 rounded-r-full border-8 border-l-0 border-emerald-700" />
              {[0, 1, 2].map((i) => <span key={i} className="animate-steam absolute left-8 top-8 size-7 rounded-full bg-white/50 blur-md" style={{ animationDelay: `${i}s` }} />)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}