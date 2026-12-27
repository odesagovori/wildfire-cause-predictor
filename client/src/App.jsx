import { useRef, useState } from "react";
import { CircleMarker, MapContainer, TileLayer, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import Scenery, { FRONT } from "./Scenery";
import { findState } from "./states";

function timeOfDay(hour) {
  if (hour === "") return "dusk";
  const h = Number(hour);
  if (h >= 5 && h < 9) return "dawn";
  if (h >= 9 && h < 17) return "day";
  if (h >= 17 && h < 21) return "dusk";
  return "night";
}

function ClickHandler({ onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng.wrap()) });
  return null;
}

const field =
  "rounded-md border border-amber-200/20 bg-stone-950/65 px-3.5 py-2.5 text-sm text-amber-50 shadow-inner backdrop-blur-md transition focus:border-orange-400/70 focus:outline-none focus:ring-2 focus:ring-orange-500/25 [color-scheme:dark]";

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
    const found = findState(point);
    const state = found && found.code;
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
      setReport({ causes, place: found.name });
    } catch {
      if (id !== request.current) return;
      setError("No answer from the station. Check that the API is running, then try again.");
    }
    setLoading(false);
  }

  return (
    <div
      className="relative min-h-screen overflow-x-clip font-body text-amber-50 selection:bg-orange-500/40"
      style={{ background: FRONT }}
    >
      <div className="pointer-events-none fixed inset-0 z-50 opacity-[0.035] mix-blend-overlay bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:3px_3px]" />

      <header className="relative h-[33rem] overflow-hidden md:h-[38rem]">
        <Scenery time={timeOfDay(hour)} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#090d16] via-[#090d16]/55 to-transparent" />

        <div className="relative mx-auto flex h-full max-w-6xl flex-col justify-start px-6 pt-12 md:pt-16">
          <span className="mb-3 inline-flex w-fit items-center gap-2 rounded-full border border-amber-100/25 bg-stone-950/55 px-3.5 py-1 font-report text-[11px] uppercase tracking-[0.22em] text-amber-200/95 shadow-lg backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-orange-400 shadow-[0_0_10px_#fb923c]" />
            USFS Fire Lookout • Sector Dispatch
          </span>
          <h1 className="max-w-2xl font-display text-5xl leading-[1.03] tracking-wide text-amber-50 drop-shadow-[0_8px_28px_rgba(0,0,0,0.75)] md:text-7xl">
            Wildfire Cause Predictor
          </h1>
          <p className="mt-4 max-w-md text-lg leading-relaxed text-amber-100/90 drop-shadow-[0_3px_14px_rgba(0,0,0,0.8)] md:text-xl">
            Spot the smoke on the ridge. The lookout runs the coordinates and tells you what likely started it.
          </p>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid max-w-6xl gap-8 px-6 pb-20 pt-2 lg:grid-cols-[1.65fr_1fr] lg:items-start">
        <section className="space-y-5">
          <div className="group relative rounded-2xl border border-amber-100/15 bg-stone-950/60 p-2 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.8)] backdrop-blur-md">
            <div className="relative isolate overflow-hidden rounded-xl border border-stone-900/80 shadow-inner">
              <MapContainer
                className="h-[29rem] w-full [&_.leaflet-tile-pane]:contrast-[1.08] [&_.leaflet-tile-pane]:brightness-[0.86] [&_.leaflet-tile-pane]:sepia-[0.45] [&_.leaflet-tile-pane]:saturate-[0.85]"
                center={[39.5, -98.35]}
                zoom={4}
              >
                <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <ClickHandler onPick={(p) => { reset(); setPoint(p); }} />
                {point && (
                  <CircleMarker
                    center={point}
                    radius={10}
                    pathOptions={{ color: "#fef3c7", weight: 3, fillColor: "#ea580c", fillOpacity: 0.95 }}
                  />
                )}
              </MapContainer>

              <div className="pointer-events-none absolute inset-0 z-[400] shadow-[inset_0_0_55px_rgba(12,10,9,0.55)]" />

              <div className="pointer-events-none absolute bottom-3 left-3 z-[400] rounded border border-amber-100/20 bg-stone-950/80 px-2.5 py-1 font-report text-[11px] tracking-wider text-amber-100/90 backdrop-blur-sm">
                {point ? `${point.lat.toFixed(4)}° N, ${Math.abs(point.lng).toFixed(4)}° W` : "AWAITING COORDINATES"}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4 rounded-xl border border-amber-100/15 bg-stone-950/55 p-4 shadow-xl backdrop-blur-md">
            <div className="flex flex-wrap items-end gap-4">
              <label className="grid gap-1.5">
                <span className="font-report text-[11px] uppercase tracking-[0.18em] text-amber-200/75">Date</span>
                <input className={field} type="date" value={date} onChange={(e) => { reset(); setDate(e.target.value); }} />
              </label>

              <label className="grid gap-1.5">
                <span className="font-report text-[11px] uppercase tracking-[0.18em] text-amber-200/75">Hour (Sky)</span>
                <select className={field} value={hour} onChange={(e) => { reset(); setHour(e.target.value); }}>
                  <option value="">Unknown</option>
                  {Array.from({ length: 24 }, (_, h) => (
                    <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>
                  ))}
                </select>
              </label>
            </div>

            <button
              onClick={predict}
              disabled={!point || !date || loading}
              className="relative cursor-pointer overflow-hidden rounded-lg border border-orange-300/30 bg-gradient-to-b from-orange-500 to-orange-700 px-7 py-2.5 text-base font-bold tracking-wide text-amber-50 shadow-[0_6px_20px_-4px_rgba(234,88,12,0.6),inset_0_1px_0_rgba(255,255,255,0.25)] transition hover:from-orange-400 hover:to-orange-600 active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
            >
              {loading ? "Scanning the ridge…" : "Radio it in"}
            </button>
          </div>
        </section>

        <aside
          aria-live="polite"
          className="paper-card relative self-start rounded-md border border-stone-400/50 bg-[#f3ebd8] p-7 font-report text-stone-900 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.75)] lg:rotate-[0.75deg]"
        >
          <div className="mx-auto -mt-10 mb-5 h-3.5 w-20 rounded-sm border border-stone-500/30 bg-stone-800/85 shadow-md" />

          <div className="flex items-start justify-between border-b-2 border-stone-800/85 pb-3">
            <div>
              <p className="text-[10px] uppercase tracking-[0.25em] text-stone-600">Incident Assessment</p>
              <h2 className="font-display text-2xl tracking-wide text-stone-900">Lookout report</h2>
            </div>
            <span className="rounded border border-stone-700/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-stone-700">
              {loading ? "LIVE" : report ? "LOGGED" : "STANDBY"}
            </span>
          </div>

          {error && (
            <div className="mt-5 rounded border-l-4 border-red-700 bg-red-900/10 p-3 text-sm font-bold text-red-900">
              {error}
            </div>
          )}

          {!report && !error && (
            <p className="mt-5 text-sm leading-relaxed text-stone-700">
              {loading
                ? "Reading the ridgeline and cross-referencing historical ignition patterns…"
                : point
                  ? `Smoke marked at ${point.lat.toFixed(2)}° N, ${Math.abs(point.lng).toFixed(2)}° W. Radio it in when ready.`
                  : "All quiet across the basin. Click anywhere inside the US map where you spot smoke."}
            </p>
          )}

          {report && (
            <>
              <p className="mt-5 text-sm leading-relaxed text-stone-800">
                Smoke reported in <strong className="underline decoration-orange-600/60 decoration-2 underline-offset-2">{report.place}</strong>.
                Most likely cause:{" "}
                <strong className="rounded bg-orange-600/15 px-1.5 py-0.5 text-orange-950">
                  {report.causes[0].cause.toLowerCase()}
                </strong>.
              </p>

              <ul className="mt-6 space-y-4">
                {report.causes.map((c, i) => (
                  <li key={c.cause}>
                    <div className="mb-1 flex justify-between text-xs font-bold tracking-wide text-stone-800">
                      <span>{c.cause}</span>
                      <span>{(c.probability * 100).toFixed(1)}%</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-stone-900/12 shadow-inner">
                      <div
                        className={`animate-grow h-full rounded-full ${
                          i === 0
                            ? "bg-gradient-to-r from-orange-700 to-orange-500"
                            : "bg-gradient-to-r from-emerald-950 to-emerald-800"
                        }`}
                        style={{ width: `${c.probability * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}

          <p className="mt-7 border-t border-dashed border-stone-500/45 pt-4 text-[11px] leading-relaxed text-stone-600">
            An estimate, not an investigation. The model only chooses among identified causes and learned from US fires from 1992 to 2011.
          </p>
        </aside>
      </main>
    </div>
  );
}