const PALETTES = {
  night: {
    sky: ["#060d18", "#0d2238", "#193c54", "#2e596e"],
    haze: "#5c8fa3",
    orb: "#ffffff",
    glow: "#cfe8ff",
    slopeLight: "#2c5369",
    ridges: ["#1b384a", "#122736", "#0b1924", "#060e16"],
    trees: "#040910",
    tower: "#0b1620",
    window: "#f4c96b",
    windowGlow: true,
    stars: true,
    clouds: false,
    cloudColor: "#487487",
    deskBeam: "rgba(176, 216, 248, 0.22)",
    deskTint: "rgba(7, 15, 28, 0.38)",
  },
  dawn: {
    sky: ["#1a2440", "#594d78", "#b86b7a", "#e8b48c", "#f7dec0"],
    haze: "#e6c3b5",
    orb: "#fffaf0",
    glow: "#ffd4a8",
    slopeLight: "#8a6d87",
    ridges: ["#655675", "#473a59", "#2b223d", "#171224"],
    trees: "#0d0916",
    tower: "#21182e",
    window: "#f5c469",
    windowGlow: true,
    stars: true,
    clouds: true,
    cloudColor: "#edd0c4",
    deskBeam: "rgba(255, 206, 172, 0.24)",
    deskTint: "rgba(33, 22, 42, 0.2)",
  },
  day: {
    sky: ["#1f64a8", "#3e89c9", "#7fc0e6", "#cbe8f5"],
    haze: "#c7dfe8",
    orb: "#ffffff",
    glow: "#fff7cc",
    slopeLight: "#7fa8bd",
    ridges: ["#5d879e", "#42687d", "#2c4a5c", "#1b303d"],
    trees: "#11222b",
    tower: "#1e2e38",
    window: "#cfe5ee",
    windowGlow: false,
    stars: false,
    clouds: true,
    cloudColor: "#eef5f7",
    deskBeam: "rgba(255, 249, 220, 0.28)",
    deskTint: "rgba(20, 34, 42, 0.06)",
  },
  golden: {
    sky: ["#4a1e33", "#9c3b2d", "#d9722c", "#f2b84b", "#fae08c"],
    haze: "#ebaa5b",
    orb: "#fffbe0",
    glow: "#ffd257",
    slopeLight: "#c96f3b",
    ridges: ["#9e4b34", "#6e2e29", "#421b21", "#210e15"],
    trees: "#14080d",
    tower: "#261118",
    window: "#ffd166",
    windowGlow: true,
    stars: false,
    clouds: true,
    cloudColor: "#f0c37d",
    deskBeam: "rgba(255, 198, 96, 0.32)",
    deskTint: "rgba(56, 20, 16, 0.14)",
  },
  dusk: {
    sky: ["#0e152e", "#2a2859", "#6b3566", "#c45b63", "#eb9e5b"],
    haze: "#c47d82",
    orb: "#fff7eb",
    glow: "#ffc285",
    slopeLight: "#7d4f73",
    ridges: ["#593861", "#3e244a", "#261636", "#130b21"],
    trees: "#0b0614",
    tower: "#1f122b",
    window: "#f7be63",
    windowGlow: true,
    stars: true,
    clouds: true,
    cloudColor: "#cfa1ad",
    deskBeam: "rgba(245, 168, 132, 0.26)",
    deskTint: "rgba(24, 14, 38, 0.26)",
  },
};

export function phaseOf(h) {
  if (h === null || h === "") return "dusk";
  const n = Number(h);
  if (n < 5 || n >= 21) return "night";
  if (n < 8) return "dawn";
  if (n < 16) return "day";
  if (n < 18) return "golden";
  return "dusk";
}

export function getLightMetrics(hour) {
  const phase = phaseOf(hour);
  const p = PALETTES[phase];
  const h = hour === null || hour === "" ? 18.5 : Number(hour);
  const ratio =
    phase === "night"
      ? (h >= 21 ? h - 21 : h + 3) / 8
      : Math.max(0, Math.min(1, (h - 5) / 16));
  const xPercent = Math.round(18 + ratio * 64);
  const skyGradient = `linear-gradient(180deg, ${p.sky.join(", ")})`;
  return { phase, xPercent, beam: p.deskBeam, tint: p.deskTint, skyGradient };
}

const rand = (n) => Math.abs(Math.sin(n * 91.7 + 173.3) * 43758.5453) % 1;

const PINE =
  "M0,-54 L3,-44 L1,-45 L7,-34 L3,-35 L10,-23 L4,-24 L13,-11 L6,-13 L15,2 L4,0 L4,12 L-4,12 L-4,0 L-15,2 L-6,-13 L-13,-11 L-4,-24 L-10,-23 L-3,-35 L-7,-34 L-1,-45 L-3,-44 Z";

// Clean, broad Firewatch-style ridges (no micro-sawtooth noise)
const RIDGE_BACK =
  "M-80,345 L90,275 L175,315 L295,215 L385,270 L515,180 L625,255 L765,140 L865,230 L990,165 L1115,248 L1255,195 L1365,252 L1520,210 L1520,540 L-80,540 Z";

const RIDGE_MID =
  "M-80,388 L125,325 L240,360 L375,278 L500,335 L655,252 L795,315 L945,250 L1095,320 L1245,268 L1375,318 L1520,295 L1520,540 L-80,540 Z";

const RIDGE_NEAR =
  "M-80,432 L165,382 L325,418 L495,365 L675,410 L865,366 L1055,414 L1255,375 L1520,408 L1520,540 L-80,540 Z";

const STARS = Array.from({ length: 120 }, (_, i) => ({
  x: rand(i + 1) * 1440,
  y: rand(i + 20) * 235,
  r: 0.5 + rand(i + 40) * 1.2,
  o: 0.25 + rand(i + 60) * 0.65,
}));

const TREES_FAR = Array.from({ length: 90 }, (_, i) => {
  const x = -40 + i * 17.5 + rand(i + 100) * 12;
  return {
    x,
    y: 416 + rand(i + 120) * 22,
    s: 0.42 + rand(i + 140) * 0.45,
  };
});

const TREES_NEAR = Array.from({ length: 64 }, (_, i) => {
  const x = -40 + i * 24.5 + rand(i + 200) * 14;
  const nearTower = Math.abs(x - 1030) < 75;
  return {
    x,
    y: 462 + rand(i + 220) * 24 + (nearTower ? 18 : 0),
    s: (nearTower ? 0.55 : 0.85) + rand(i + 240) * 0.65,
  };
});

export default function Scene({ hour }) {
  const { phase, xPercent } = getLightMetrics(hour);
  const p = PALETTES[phase];
  const orbX = (xPercent / 100) * 1440;
  const orbY = phase === "night" ? 112 : 132;

  return (
    <div className="scene-wrapper" data-phase={phase} aria-hidden="true">
      <svg
        className="scene"
        viewBox="0 0 1440 520"
        preserveAspectRatio="xMidYMax slice"
      >
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            {p.sky.map((color, i) => (
              <stop
                key={i}
                offset={`${(i / (p.sky.length - 1)) * 100}%`}
                style={{ stopColor: color }}
              />
            ))}
          </linearGradient>

          <linearGradient id="valleyMist" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: p.haze }} stopOpacity="0" />
            <stop offset="60%" style={{ stopColor: p.haze }} stopOpacity="0.22" />
            <stop offset="100%" style={{ stopColor: p.haze }} stopOpacity="0.52" />
          </linearGradient>

          <radialGradient id="orbGlow">
            <stop offset="0%" style={{ stopColor: p.orb }} stopOpacity="0.95" />
            <stop offset="22%" style={{ stopColor: p.glow }} stopOpacity="0.65" />
            <stop offset="55%" style={{ stopColor: p.glow }} stopOpacity="0.22" />
            <stop offset="100%" style={{ stopColor: p.glow }} stopOpacity="0" />
          </radialGradient>

          <radialGradient id="winGlow">
            <stop offset="0%" stopColor="#ffd166" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#ff9f43" stopOpacity="0" />
          </radialGradient>

          <filter id="orbBloom" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="softCloud" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="20" />
          </filter>
        </defs>

        <rect x="-80" width="1600" height="540" fill="url(#skyGrad)" />

        {p.stars &&
          STARS.map((s, i) => (
            <circle
              key={i}
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill="#f4f8fc"
              opacity={phase === "night" ? s.o : s.o * 0.35}
            />
          ))}

        {p.clouds && (
          <g fill={p.cloudColor} filter="url(#softCloud)" opacity={phase === "day" ? 0.52 : 0.25}>
            <ellipse cx="480" cy="155" rx="185" ry="26" />
            <ellipse cx="1140" cy="170" rx="220" ry="30" />
          </g>
        )}

        <g className="orb" transform={`translate(${orbX} ${orbY})`}>
          <circle r="155" fill="url(#orbGlow)" />
          <circle
            r={phase === "night" ? 20 : 27}
            fill={p.orb}
            filter="url(#orbBloom)"
          />
        </g>

        <path d={RIDGE_BACK} style={{ fill: p.ridges[0] }} />
        <rect x="-80" y="210" width="1600" height="175" fill="url(#valleyMist)" />

        <path d={RIDGE_MID} style={{ fill: p.ridges[1] }} />
        <rect x="-80" y="290" width="1600" height="145" fill="url(#valleyMist)" opacity="0.7" />
        <path d={RIDGE_NEAR} style={{ fill: p.ridges[2] }} />

        <g style={{ fill: p.ridges[3] }} opacity="0.9">
          {TREES_FAR.map((t, i) => (
            <path
              key={i}
              d={PINE}
              transform={`translate(${t.x} ${t.y}) scale(${t.s})`}
            />
          ))}
        </g>

        <g transform="translate(1030 404) scale(0.76)">
          <path d="M36,-48 Q115,-8 190,-18" fill="none" stroke={p.tower} strokeWidth="2" />
          <line x1="190" y1="-18" x2="190" y2="85" stroke={p.tower} strokeWidth="3" />
          <g stroke={p.tower} strokeWidth="5" fill="none">
            <line x1="-26" y1="-44" x2="-40" y2="95" />
            <line x1="26" y1="-44" x2="40" y2="95" />
            <path d="M-28,-18 L30,24 M28,-18 L-30,24" strokeWidth="3" />
            <path d="M-33,24 L36,68 M33,24 L-36,68" strokeWidth="3" />
          </g>
          {/* Catwalk deck + subtle railing */}
          <rect x="-46" y="-52" width="92" height="9" style={{ fill: p.tower }} />
          <path d="M-44,-52 V-62 H44 V-52" fill="none" stroke={p.tower} strokeWidth="2" />
          {/* Cabin seated flush on the deck */}
          <rect x="-32" y="-82" width="64" height="32" style={{ fill: p.tower }} />
          <path d="M-44,-80 L0,-102 L44,-80 Z" style={{ fill: p.tower }} />
          {p.windowGlow && <circle cx="0" cy="-66" r="56" fill="url(#winGlow)" />}
          {[-22, -10, 2, 14].map((x) => (
            <rect
              key={x}
              x={x}
              y="-75"
              width="8"
              height="13"
              rx="1"
              style={{ fill: p.window }}
            />
          ))}
        </g>

        <path d={RIDGE_NEAR} style={{ fill: p.ridges[3] }} transform="translate(0 52)" />
        <g style={{ fill: p.trees }}>
          {TREES_NEAR.map((t, i) => (
            <path
              key={i}
              d={PINE}
              transform={`translate(${t.x} ${t.y}) scale(${t.s})`}
            />
          ))}
        </g>
        <rect x="-80" y="485" width="1600" height="55" style={{ fill: p.trees }} />
      </svg>

      <div className="header-scrim" />
    </div>
  );
}