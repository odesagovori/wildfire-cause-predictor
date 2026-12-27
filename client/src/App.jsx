import { useEffect, useRef, useState } from "react";
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { geoContains } from "d3-geo";
import { feature } from "topojson-client";
import usAtlas from "us-atlas/states-10m.json";
import "leaflet/dist/leaflet.css";
import Scene, { getLightMetrics } from "./Scene";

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

const CONUS_BOUNDS = [
  [24.396308, -124.848974],
  [49.384358, -66.885444],
];

const clock = (h) => `${h % 12 || 12}:00 ${h < 12 ? "AM" : "PM"}`;
const fmtCoord = (lat, lng) =>
  `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? "N" : "S"}, ${Math.abs(lng).toFixed(2)}°${lng >= 0 ? "E" : "W"}`;

function ClickHandler({ onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng.wrap()) });
  return null;
}

function MapSync({ bounds = CONUS_BOUNDS }) {
  const map = useMap();
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const fit = () => {
      map.invalidateSize();
      map.fitBounds(bounds, { padding: [14, 14], animate: false });
    };

    const t = setTimeout(fit, 140);
    return () => clearTimeout(t);
  }, [map, bounds]);

  return null;
}

export default function App() {
  const [point, setPoint] = useState(null);
  const [date, setDate] = useState("2015-07-18");
  const [hour, setHour] = useState("18");
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const request = useRef(0);

  function reset() {
    request.current += 1;
    setReport(null);
    setError("");
    setLoading(false);
  }

  function clearPoint() {
    reset();
    setPoint(null);
  }

  async function predict(explainCause) {
    if (!point || !date) return;
    reset();
    const id = request.current;
    const found = states.find((s) => geoContains(s, [point.lng, point.lat]));
    const state = found && CODES[found.properties.name];
    if (!state) {
      return setError("That spot is outside the US. Pick a point on land inside it.");
    }

    setLoading(true);
    try {
      const body = {
        latitude: point.lat,
        longitude: point.lng,
        state,
        date,
        hour: hour === "" ? null : Number(hour),
      };
      if (typeof explainCause === "string") {
        body.explainCause = explainCause;
      }

      const res = await fetch("/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (id !== request.current) return;
      setReport({
        causes: data.causes,
        explainedCause: data.explainedCause,
        explanation: data.explanation,
        place: found.properties.name,
        date,
        hour,
        coords: fmtCoord(point.lat, point.lng),
      });
    } catch {
      if (id !== request.current) return;
      setError("No answer from the station. Check that the API is running, then try again.");
    }
    setLoading(false);
  }

  const h = hour === "" ? null : Number(hour);
  const { phase, xPercent, beam, tint, skyGradient } = getLightMetrics(hour);
  const night = phase === "night";
  const golden = phase === "golden" || phase === "dusk";
  const day = new Date(date + "T12:00");

  return (
    <div
      className={`desk min-h-screen font-body text-stone-800 phase-${phase}`}
      style={{
        "--orb-x": `${xPercent}%`,
        "--desk-beam": beam,
        "--desk-tint": tint,
      }}
    >
      {/* Directional sun / moonlight wash across the desk */}
      <div className="desk-light" aria-hidden="true" />

      <header className="sky-header" style={{ background: skyGradient }}>
        <Scene hour={hour} />
        <div className="sky-title">
          <div className="sky-badge">
            <span className="sky-dot" aria-hidden="true" />
            <span>Lookout Station 04 &middot; 1992–2015 Archive</span>
          </div>
          <h1 className="sky-heading">
            Wildfire Cause
            <span>Predictor</span>
          </h1>
          <div className="sky-rule" aria-hidden="true">
            <span />
            <i />
            <span />
          </div>
          <p className="sky-sub">
            Plot the smoke on the chart, dial in the date and hour, and key the handset for a dispatch estimate.
          </p>
          <a href="#desk-station" className="sky-scroll">
            Scroll to desk
          </a>
        </div>
      </header>

      <div
        id="desk-station"
        className="relative z-10 mx-auto grid max-w-7xl gap-8 px-4 py-7 md:px-8 lg:grid-cols-[1.7fr_1fr]"
      >
        <main className="space-y-7">
          {/* Drafting chart with brass corner brackets */}
          <section className="draft-chart relative -rotate-[0.4deg] rounded-xl bg-[#272320] p-3.5 shadow-2xl">
            <span className="bracket tl" />
            <span className="bracket tr" />
            <span className="bracket bl" />
            <span className="bracket br" />
            <div className="relative isolate overflow-hidden rounded-md border border-[#b6986c]/40">
              <MapContainer
                className="h-[42vh] min-h-72 w-full [&_.leaflet-tile-pane]:sepia-[.45] [&_.leaflet-tile-pane]:contrast-105"
                bounds={CONUS_BOUNDS}
                boundsOptions={{ padding: [14, 14] }}
                zoomSnap={0.5}
                minZoom={3}
              >
                <MapSync bounds={CONUS_BOUNDS} />
                <TileLayer
                  attribution="&copy; OpenStreetMap contributors"
                  url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <ClickHandler
                  onPick={(p) => {
                    reset();
                    setPoint(p);
                  }}
                />
                {point && (
                  <CircleMarker
                    center={point}
                    radius={13}
                    pathOptions={{
                      color: "#d97736",
                      weight: 4,
                      fillColor: "#241914",
                      fillOpacity: 0.9,
                    }}
                  />
                )}
              </MapContainer>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#d6c6ad]">
              <span className="font-report tracking-wide">
                {point ? `PIN: ${fmtCoord(point.lat, point.lng)}` : "PIN: UNMARKED"}
              </span>
              {point && (
                <button
                  type="button"
                  onClick={clearPoint}
                  className="cursor-pointer rounded border border-[#b6986c]/35 bg-[#332b26] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#efe4cf] transition hover:border-[#e4c694]/70"
                >
                  Clear pin
                </button>
              )}
            </div>
          </section>

          <div className="grid items-end gap-6 sm:grid-cols-3">
            {/* Vertical timber flip plaque */}
            <label className="plaque block rotate-1 overflow-hidden rounded-lg bg-[#231d1a] text-center text-[#e9decb] shadow-xl">
              <span className="block border-b border-[#b6986c]/35 bg-[#7c3226] py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#f3e8d4]">
                {date ? day.toLocaleDateString("en-US", { month: "short" }) : "DATE"}
              </span>
              <span className="block py-2 font-hand text-7xl leading-none">
                {date ? day.getDate() : "?"}
              </span>
              <input
                type="date"
                value={date}
                onChange={(e) => {
                  reset();
                  setDate(e.target.value);
                }}
                className="date-input mx-auto mb-3 block w-[84%] rounded border border-[#b6986c]/40 bg-[#332b26] px-2.5 py-1 text-xs text-[#efe4cf]"
              />
            </label>

            {/* Astrolabe-style sun / moon dial */}
            <div className="text-center">
              <div
                className={`astrolabe relative mx-auto size-40 rounded-full border-[6px] border-[#8c6d46] shadow-xl transition-colors duration-700 ${
                  night ? "bg-[#101c2c]" : golden ? "bg-[#5c3524]" : "bg-[#2e4957]"
                }`}
              >
                <div
                  className="absolute inset-0 transition-transform duration-700"
                  style={{ transform: `rotate(${((h ?? 12) - 12) * 15}deg)` }}
                >
                  <span
                    className={`absolute left-1/2 top-2.5 size-6 -translate-x-1/2 rounded-full ${
                      night
                        ? "bg-[#eef6ff] shadow-[0_0_16px_rgba(210,235,255,0.85)]"
                        : "bg-[#fff1a8] shadow-[0_0_20px_rgba(255,216,102,0.85)]"
                    }`}
                  />
                </div>
                <span className="absolute inset-0 m-auto h-fit w-fit rounded border border-[#b6986c]/40 bg-[#1d1815]/90 px-3 py-1 text-xs font-bold tracking-wider text-[#efe4cf]">
                  {h === null ? "ANY HR" : clock(h)}
                </span>
              </div>
              <input
                type="range"
                min="-1"
                max="23"
                value={h ?? -1}
                aria-label="Hour of discovery"
                onChange={(e) => {
                  reset();
                  setHour(e.target.value === "-1" ? "" : e.target.value);
                }}
                className="mt-3 w-full accent-[#c96a36]"
              />
            </div>

            {/* Angular field handset */}
            <div className="handset relative mx-auto mt-10 w-36 -rotate-2 rounded-2xl bg-[#1f2424] p-3.5 text-[#e6ddd0] shadow-2xl">
              <span className="ptt-rail" aria-hidden="true" />
              <span className="antenna" aria-hidden="true" />
              <div className="mb-3 flex items-center justify-between text-[10px] uppercase tracking-widest text-[#a99e8e]">
                <span>CH-04</span>
                <span
                  className={`size-2 rounded-full ${
                    loading ? "animate-ping bg-amber-300" : "bg-[#b84a32]"
                  }`}
                />
              </div>
              <div className="mb-3 grid grid-cols-5 gap-1">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
                  <span key={i} className="h-1 rounded-sm bg-[#3a4242]" />
                ))}
              </div>
              <button
                type="button"
                onClick={() => predict()}
                disabled={!point || !date || loading}
                className="w-full cursor-pointer rounded-lg border border-[#d48652]/50 bg-[#8f3d24] py-4 text-xs font-bold uppercase tracking-widest text-[#f6eee2] shadow-[0_4px_0_#4d1e10] transition active:translate-y-1 active:shadow-none disabled:cursor-default disabled:opacity-45"
              >
                {loading ? "TX…" : "Radio it in"}
              </button>
            </div>
          </div>
        </main>

        <div className="space-y-8">
          {/* Slate clipboard + dispatch sheet */}
          <aside
            aria-live="polite"
            className="slate-board relative mt-2 rotate-[0.8deg] rounded-xl bg-[#262523] p-3.5 pt-8 shadow-2xl"
          >
            <span className="clip-bar" />
            <div className="paper flex min-h-96 flex-col rounded-sm border border-[#b9ab90] p-5 font-report text-stone-800">
              <h2 className="border-b border-stone-700/40 pb-1.5 text-center text-lg font-bold uppercase tracking-[0.16em]">
                Lookout Report
              </h2>
              {error && <p className="mt-4 font-bold text-[#8f2d1e]">{error}</p>}
              {!report && !error && (
                <div className="mt-4 space-y-2 text-sm">
                  <p>
                    {loading
                      ? "Listening for the reply…"
                      : point
                      ? "Smoke marked. Set the date and hour, then radio it in."
                      : "All quiet. Click the chart where you see smoke."}
                  </p>
                  {point && (
                    <p className="text-xs text-stone-600">
                      Target: {fmtCoord(point.lat, point.lng)} &middot; {date || "no date"} &middot;{" "}
                      {h === null ? "any hour" : clock(h)}
                    </p>
                  )}
                </div>
              )}
              {report && (
                <>
                  <p className="mt-4 text-sm">Smoke reported in {report.place}.</p>
                  <p className="mt-1 text-[11px] text-stone-600">
                    {report.date} &middot;{" "}
                    {report.hour === "" ? "ANY HR" : clock(Number(report.hour))} &middot;{" "}
                    {report.coords}
                  </p>
                  <p className="mx-auto my-4 w-fit -rotate-2 border-2 border-double border-[#8f2d1e] px-4 py-1.5 text-center text-base font-bold uppercase tracking-wider text-[#8f2d1e]">
                    Likely: {report.causes[0].cause}
                  </p>
                  <ul className="space-y-2.5">
                    {report.causes.map((c) => (
                      <li key={c.cause} className="block">
                        <div className="flex justify-between gap-2 text-xs">
                          <span className="truncate">{c.cause}</span>
                          <span className="shrink-0 tabular-nums">
                            {(c.probability * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div className="mt-1 h-2.5 w-full overflow-hidden bg-stone-900/15">
                          <div
                            className="animate-grow h-full bg-[#9e4324]"
                            style={{ width: `${c.probability * 100}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>

                  {report.explanation && (
                    <div className="mt-4 border-t border-dashed border-stone-700/40 pt-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-stone-700">
                          Drivers ({report.explainedCause})
                        </span>
                        <select
                          value={report.explainedCause}
                          onChange={(e) => predict(e.target.value)}
                          aria-label="Cause to explain"
                          className="rounded border border-stone-700/35 bg-[#e8dcc4] px-1.5 py-0.5 text-[11px] text-stone-800"
                        >
                          {report.causes.map((c) => (
                            <option key={c.cause} value={c.cause}>
                              {c.cause}
                            </option>
                          ))}
                        </select>
                      </div>

                      <p className="mt-1 text-[10px] text-stone-600">
                        Base {(report.explanation.baseValue * 100).toFixed(1)}% &rarr;{" "}
                        {(report.explanation.predictedValue * 100).toFixed(1)}% (grouped Kernel SHAP)
                      </p>

                      <ul className="mt-2 space-y-1.5">
                        {report.explanation.drivers.map((d) => {
                          const positive = d.shap >= 0;
                          const pct = Math.min(100, Math.abs(d.shap) * 220);
                          return (
                            <li key={d.id} className="text-[11px]">
                              <div className="flex justify-between gap-2">
                                <span className="truncate">{d.label}</span>
                                <span
                                  className={
                                    positive ? "font-bold text-[#8f2d1e]" : "text-[#2c5369]"
                                  }
                                >
                                  {positive ? "+" : ""}
                                  {(d.shap * 100).toFixed(1)}%
                                </span>
                              </div>
                              <div className="mt-0.5 h-1.5 w-full bg-stone-900/10">
                                <div
                                  className={positive ? "h-full bg-[#9e4324]" : "h-full bg-[#3b6978]"}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                  <p className="mt-auto pt-4 text-[10px] leading-tight text-stone-600">
                    Independent calibrated scores per cause (not softmax-normalized to 100%).
                  </p>
                </>
              )}
            </div>
          </aside>

          {/* Sage field card + stoneware mug */}
          <div className="flex items-start gap-8">
            <div className="flex-1 -rotate-1 rounded-sm border border-[#6e7868]/40 bg-[#c9ccb8] p-4 font-hand text-2xl leading-7 text-[#1f261f] shadow-xl">
              Note to self: estimate only, not proof. 54.8% on 2014–2015 fires (baseline 48.5%). Identified causes, 1992–2011.
            </div>
            <div
              aria-hidden="true"
              className="mug relative mr-7 mt-3 size-24 shrink-0 rounded-full border-[10px] border-[#4c6158] bg-[#24160f] shadow-[0_14px_24px_rgba(0,0,0,0.65),inset_0_0_0_2px_rgba(235,214,172,0.18)]"
            >
              <span className="mug-sheen" />
              <span className="absolute -right-7 top-5 h-7 w-7 rounded-r-full border-[6px] border-l-0 border-[#4c6158]" />
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="animate-steam absolute left-7 top-6 size-6 rounded-full bg-[#efe8da]/40 blur-md"
                  style={{ animationDelay: `${i}s` }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}