const PALETTES = {
  night: {
    sky: ["#050c17", "#0c2138", "#183d59", "#2c5d75"],
    haze: "#6da0b5",
    orb: "#ffffff",
    glow: "#d8ecff",
    rim: "#8ec5e0",
    slopeLight: "#3b6e87",
    ridges: ["#1d3d52", "#13293a", "#0c1b27", "#071019"],
    trees: "#050b12",
    tower: "#0c1824",
    window: "#ffd478",
    windowGlow: true,
    stars: true,
    clouds: false,
    cloudColor: "#487487",
    birds: false,
    fireflies: true,
    fireflyColor: "#ffe47a",
    deskBeam: "rgba(176, 216, 248, 0.22)",
    deskTint: "rgba(7, 15, 28, 0.38)",
  },
  dawn: {
    sky: ["#1a2440", "#594d78", "#b86b7a", "#e8b48c", "#f7dec0"],
    haze: "#e6c3b5",
    orb: "#fffaf0",
    glow: "#ffd4a8",
    rim: "#f2c6a8",
    slopeLight: "#a67d96",
    ridges: ["#655675", "#473a59", "#2b223d", "#171224"],
    trees: "#0d0916",
    tower: "#21182e",
    window: "#f5c469",
    windowGlow: true,
    stars: true,
    clouds: true,
    cloudColor: "#edd0c4",
    birds: true,
    fireflies: false,
    fireflyColor: "#ffe47a",
    deskBeam: "rgba(255, 206, 172, 0.24)",
    deskTint: "rgba(33, 22, 42, 0.2)",
  },
  day: {
    sky: ["#1f64a8", "#3e89c9", "#7fc0e6", "#cbe8f5"],
    haze: "#c7dfe8",
    orb: "#ffffff",
    glow: "#fff7cc",
    rim: "#d8eef7",
    slopeLight: "#8eb9cf",
    ridges: ["#5d879e", "#42687d", "#2c4a5c", "#1b303d"],
    trees: "#11222b",
    tower: "#1e2e38",
    window: "#cfe5ee",
    windowGlow: false,
    stars: false,
    clouds: true,
    cloudColor: "#eef5f7",
    birds: true,
    fireflies: false,
    fireflyColor: "#ffe47a",
    deskBeam: "rgba(255, 249, 220, 0.28)",
    deskTint: "rgba(20, 34, 42, 0.06)",
  },
  golden: {
    sky: ["#4a1e33", "#9c3b2d", "#d9722c", "#f2b84b", "#fae08c"],
    haze: "#ebaa5b",
    orb: "#fffbe0",
    glow: "#ffd257",
    rim: "#ffbe6b",
    slopeLight: "#df8647",
    ridges: ["#9e4b34", "#6e2e29", "#421b21", "#210e15"],
    trees: "#14080d",
    tower: "#261118",
    window: "#ffd166",
    windowGlow: true,
    stars: false,
    clouds: true,
    cloudColor: "#f0c37d",
    birds: true,
    fireflies: false,
    fireflyColor: "#ffd86b",
    deskBeam: "rgba(255, 198, 96, 0.32)",
    deskTint: "rgba(56, 20, 16, 0.14)",
  },
  dusk: {
    sky: ["#0e152e", "#2a2859", "#6b3566", "#c45b63", "#eb9e5b"],
    haze: "#c47d82",
    orb: "#fff7eb",
    glow: "#ffc285",
    rim: "#f0a98c",
    slopeLight: "#995f85",
    ridges: ["#593861", "#3e244a", "#261636", "#130b21"],
    trees: "#0b0614",
    tower: "#1f122b",
    window: "#f7be63",
    windowGlow: true,
    stars: true,
    clouds: true,
    cloudColor: "#cfa1ad",
    birds: false,
    fireflies: true,
    fireflyColor: "#ffd97d",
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

const PINE_FULL =
  "M0,-62 C2,-54 3,-50 4,-48 L10,-43 C7,-42 6,-42 5,-42 L15,-32 C11,-32 9,-32 7,-33 L20,-20 C15,-20 12,-21 9,-22 L24,-6 C18,-7 14,-8 10,-10 L26,6 C17,5 10,4 4,3 L4,15 L-4,15 L-4,3 C-10,4 -17,5 -26,6 L-10,-10 C-14,-8 -18,-7 -24,-6 L-9,-22 C-12,-21 -15,-20 -20,-20 L-7,-33 C-9,-32 -11,-32 -15,-32 L-5,-42 C-6,-42 -7,-42 -10,-43 L-4,-48 C-3,-50 -2,-54 0,-62 Z";

const PINE_SLIM =
  "M0,-68 C1.5,-58 2,-53 3,-50 L8,-44 C5,-44 4,-44 3,-44 L12,-31 C9,-31 7,-32 5,-32 L15,-16 C11,-17 8,-18 6,-19 L17,-1 C11,-2 6,-3 3,-3 L3,15 L-3,15 L-3,-3 C-6,-3 -11,-2 -17,-1 L-6,-19 C-8,-18 -11,-17 -15,-16 L-5,-32 C-7,-32 -9,-31 -12,-31 L-3,-44 C-4,-44 -5,-44 -8,-44 L-3,-50 C-2,-53 -1.5,-58 0,-68 Z";

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function buildCraggyRidge(knots, { step = 12, jagAmp = 10, seed = 1, bottom = 540 } = {}) {
  const pts = [];
  for (let i = 0; i < knots.length - 1; i++) {
    const [x0, y0] = knots[i];
    const [x1, y1] = knots[i + 1];
    const span = x1 - x0;
    const steps = Math.max(1, Math.round(span / step));

    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const x = x0 + span * t;
      const baseY = lerp(y0, y1, t);

      const edgeDist = Math.min(t, 1 - t);
      const envelope = smoothstep(Math.min(1, edgeDist * 4.5));

      const waveA = Math.sin(x * 0.031 + seed * 3.7) * 0.55;
      const waveB = (1 - Math.abs(Math.sin(x * 0.079 + seed * 1.9))) * 0.45;
      const micro = (rand(Math.round(x * 0.5) + seed * 97) - 0.5) * 0.7;
      const y = baseY + (waveA + waveB * 0.65 + micro) * jagAmp * envelope;

      pts.push([Number(x.toFixed(1)), Number(y.toFixed(1))]);
    }
  }
  const last = knots[knots.length - 1];
  pts.push([last[0], last[1]]);

  const d = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x},${y}`).join(" ");
  return `${d} L${last[0]},${bottom} L${knots[0][0]},${bottom} Z`;
}

const BACK_KNOTS = [
  [-80, 345],
  [95, 295],
  [215, 206],
  [330, 292],
  [445, 244],
  [565, 316],
  [745, 218],
  [945, 118],
  [1165, 148],
  [1365, 92],
  [1520, 138],
];

const MID_KNOTS = [
  [-80, 398],
  [120, 352],
  [265, 318],
  [395, 358],
  [560, 292],
  [735, 336],
  [925, 264],
  [1120, 298],
  [1325, 245],
  [1520, 276],
];

const NEAR_KNOTS = [
  [-80, 444],
  [65, 378],
  [165, 396],
  [295, 424],
  [485, 386],
  [685, 418],
  [885, 384],
  [1105, 412],
  [1315, 378],
  [1520, 404],
];

const RIDGE_BACK = buildCraggyRidge(BACK_KNOTS, { step: 11, jagAmp: 12, seed: 1.4 });
const RIDGE_MID = buildCraggyRidge(MID_KNOTS, { step: 14, jagAmp: 8.5, seed: 3.1 });
const RIDGE_NEAR = buildCraggyRidge(NEAR_KNOTS, { step: 18, jagAmp: 5.5, seed: 5.7 });

const STARS = Array.from({ length: 120 }, (_, i) => ({
  x: rand(i + 1) * 1440,
  y: rand(i + 20) * 235,
  r: 0.5 + rand(i + 40) * 1.2,
  o: 0.25 + rand(i + 60) * 0.65,
}));

const BIRDS = [
  { x: 250, y: 126, s: 0.85, tilt: -6 },
  { x: 274, y: 118, s: 0.72, tilt: -4 },
  { x: 296, y: 113, s: 0.92, tilt: -3 },
  { x: 320, y: 120, s: 0.68, tilt: -2 },
  { x: 342, y: 130, s: 0.78, tilt: -1 },
  { x: 645, y: 92, s: 0.62, tilt: -5 },
  { x: 668, y: 98, s: 0.55, tilt: -3 },
];

const FIREFLIES = Array.from({ length: 24 }, (_, i) => ({
  x: 110 + rand(i + 310) * 1240,
  y: 416 + rand(i + 340) * 76,
  r: 1.5 + rand(i + 370) * 1.8,
  opacity: 0.35 + rand(i + 400) * 0.6,
  dx: (rand(i + 430) - 0.5) * 18,
  dy: (rand(i + 460) - 0.5) * 12,
}));

const TREES_FAR = Array.from({ length: 105 }, (_, i) => {
  const x = -40 + i * 15.2 + rand(i + 100) * 11;
  return {
    x,
    y: 416 + rand(i + 120) * 22,
    sx: (0.36 + rand(i + 140) * 0.34) * (rand(i + 145) > 0.5 ? 1 : -1),
    sy: 0.38 + rand(i + 140) * 0.42,
    lean: (rand(i + 150) - 0.5) * 4,
    slim: i % 3 === 0,
  };
});

const TREES_MID_BAND = Array.from({ length: 78 }, (_, i) => {
  const x = -40 + i * 20 + rand(i + 160) * 12;
  const nearTower = Math.abs(x - 1030) < 78;
  return {
    x,
    y: 444 + rand(i + 170) * 18 + (nearTower ? 14 : 0),
    sx: ((nearTower ? 0.42 : 0.62) + rand(i + 180) * 0.42) * (rand(i + 185) > 0.5 ? 1 : -1),
    sy: (nearTower ? 0.48 : 0.72) + rand(i + 180) * 0.52,
    lean: (rand(i + 190) - 0.5) * 5,
    slim: i % 2 === 0,
  };
});

const TREES_NEAR = Array.from({ length: 58 }, (_, i) => {
  const x = -40 + i * 27 + rand(i + 200) * 15;
  const nearTower = Math.abs(x - 1030) < 86;
  return {
    x,
    y: 468 + rand(i + 220) * 20 + (nearTower ? 22 : 0),
    sx: ((nearTower ? 0.5 : 0.78) + rand(i + 240) * 0.58) * (rand(i + 245) > 0.5 ? 1 : -1),
    sy: (nearTower ? 0.62 : 0.96) + rand(i + 240) * 0.72,
    lean: (rand(i + 250) - 0.5) * 6,
    slim: i % 4 === 0,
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
            <stop offset="60%" style={{ stopColor: p.haze }} stopOpacity="0.24" />
            <stop offset="100%" style={{ stopColor: p.haze }} stopOpacity="0.56" />
          </linearGradient>

          <linearGradient id="slopeGlaze" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" style={{ stopColor: p.slopeLight }} stopOpacity="0.32" />
            <stop offset="100%" style={{ stopColor: p.slopeLight }} stopOpacity="0" />
          </linearGradient>

          <radialGradient id="orbGlow">
            <stop offset="0%" style={{ stopColor: p.orb }} stopOpacity="0.96" />
            <stop offset="22%" style={{ stopColor: p.glow }} stopOpacity="0.68" />
            <stop offset="55%" style={{ stopColor: p.glow }} stopOpacity="0.24" />
            <stop offset="100%" style={{ stopColor: p.glow }} stopOpacity="0" />
          </radialGradient>

          <radialGradient id="winGlow">
            <stop offset="0%" stopColor="#ffe08a" stopOpacity="0.72" />
            <stop offset="45%" stopColor="#ffaa44" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#ff9f43" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="towerAura">
            <stop offset="0%" style={{ stopColor: p.rim }} stopOpacity="0.22" />
            <stop offset="100%" style={{ stopColor: p.rim }} stopOpacity="0" />
          </radialGradient>

          <clipPath id="backRidgeClip">
            <path d={RIDGE_BACK} />
          </clipPath>

          <filter id="orbBloom" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="softCloud" x="-60%" y="-120%" width="220%" height="340%">
            <feGaussianBlur stdDeviation="24" />
          </filter>

          <filter id="fireflyGlow" x="-200%" y="-200%" width="500%" height="500%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="ridgeGrain" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="14" result="noise" />
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 1   0 0 0 0 1   0 0 0 0 1  0 0 0 0.055 0"
              in="noise"
              result="grain"
            />
            <feComposite in="grain" in2="SourceGraphic" operator="in" />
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

        {p.birds && (
          <g
            stroke={p.ridges[3]}
            strokeWidth="1.9"
            fill="none"
            strokeLinecap="round"
            opacity={phase === "day" ? 0.62 : 0.42}
          >
            {BIRDS.map((b, i) => (
              <path
                key={i}
                d="M-9,2 Q-4,-5 0,0 Q4,-5 9,2"
                transform={`translate(${b.x} ${b.y}) rotate(${b.tilt}) scale(${b.s})`}
              />
            ))}
          </g>
        )}

        {p.clouds && (
          <g fill={p.cloudColor} filter="url(#softCloud)" opacity={phase === "day" ? 0.38 : 0.2}>
            <ellipse cx="470" cy="154" rx="140" ry="18" />
            <ellipse cx="555" cy="148" rx="95" ry="14" />
            <ellipse cx="1115" cy="166" rx="165" ry="20" />
            <ellipse cx="1225" cy="158" rx="115" ry="15" />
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

        <g clipPath="url(#backRidgeClip)">
          <path d={RIDGE_BACK} style={{ fill: p.ridges[0] }} />
          <rect x="-80" y="90" width="1600" height="320" fill="url(#slopeGlaze)" />
          <rect x="-80" y="90" width="1600" height="320" filter="url(#ridgeGrain)" />
        </g>
        <rect x="-80" y="210" width="1600" height="175" fill="url(#valleyMist)" />

        <path d={RIDGE_MID} style={{ fill: p.ridges[1] }} />
        <rect x="-80" y="290" width="1600" height="145" fill="url(#valleyMist)" opacity="0.72" />
        <path d={RIDGE_NEAR} style={{ fill: p.ridges[2] }} />

        <g style={{ fill: p.ridges[3] }} opacity="0.88">
          {TREES_FAR.map((t, i) => (
            <path
              key={i}
              d={t.slim ? PINE_SLIM : PINE_FULL}
              transform={`translate(${t.x} ${t.y}) skewX(${t.lean}) scale(${t.sx} ${t.sy})`}
            />
          ))}
        </g>

        {/* Detailed Firewatch-style timber & steel lookout tower */}
        <g transform="translate(1030 404) scale(0.8)">
          <path
            d="M44,-54 Q122,-10 198,-24"
            fill="none"
            stroke={p.tower}
            strokeWidth="1.6"
            opacity="0.85"
          />
          <line x1="198" y1="-34" x2="198" y2="96" stroke={p.tower} strokeWidth="3.2" />
          <line x1="191" y1="-25" x2="205" y2="-25" stroke={p.tower} strokeWidth="2.2" />

          <g stroke={p.tower} fill="none" strokeLinecap="round">
            <line x1="-22" y1="-44" x2="-46" y2="108" strokeWidth="6" />
            <line x1="22" y1="-44" x2="46" y2="108" strokeWidth="6" />
            <line x1="-11" y1="-44" x2="-18" y2="106" strokeWidth="2.4" opacity="0.7" />
            <line x1="11" y1="-44" x2="18" y2="106" strokeWidth="2.4" opacity="0.7" />

            <line x1="-29" y1="-6" x2="29" y2="-6" strokeWidth="3.2" />
            <line x1="-35" y1="34" x2="35" y2="34" strokeWidth="3.5" />
            <line x1="-41" y1="74" x2="41" y2="74" strokeWidth="3.8" />

            <line x1="-24" y1="-42" x2="29" y2="-6" strokeWidth="2.6" />
            <line x1="24" y1="-42" x2="-29" y2="-6" strokeWidth="2.6" />
            <line x1="-29" y1="-6" x2="35" y2="34" strokeWidth="2.8" />
            <line x1="29" y1="-6" x2="-35" y2="34" strokeWidth="2.8" />
            <line x1="-35" y1="34" x2="41" y2="74" strokeWidth="3" />
            <line x1="35" y1="34" x2="-41" y2="74" strokeWidth="3" />
          </g>

          <path
            d="M-46,-44 L-24,-58 M46,-44 L24,-58"
            stroke={p.tower}
            strokeWidth="3.5"
            fill="none"
          />

          <rect x="-54" y="-54" width="108" height="7" rx="1" style={{ fill: p.tower }} />
          <rect x="-50" y="-47" width="100" height="3.5" style={{ fill: p.tower }} opacity="0.78" />
          <path d="M-52,-54 V-68 H52 V-54" fill="none" stroke={p.tower} strokeWidth="2.4" />
          <line x1="0" y1="-68" x2="0" y2="-54" stroke={p.tower} strokeWidth="2" />
          {[-42, -32, -22, -12, 12, 22, 32, 42].map((bx) => (
            <line
              key={bx}
              x1={bx}
              y1="-66"
              x2={bx}
              y2="-54"
              stroke={p.tower}
              strokeWidth="1.5"
            />
          ))}

          <path d="M44,-54 L66,28" stroke={p.tower} strokeWidth="2.6" fill="none" />
          <path
            d="M47,-43 H55 M50,-30 H58 M53,-17 H61 M56,-4 H64 M59,9 H67"
            stroke={p.tower}
            strokeWidth="1.8"
            fill="none"
          />

          <rect x="-34" y="-92" width="68" height="38" rx="1" style={{ fill: p.tower }} />
          <rect x="-37" y="-56" width="74" height="3" style={{ fill: p.tower }} opacity="0.85" />
          <rect x="-36" y="-93" width="4" height="39" style={{ fill: p.tower }} />
          <rect x="32" y="-93" width="4" height="39" style={{ fill: p.tower }} />

          <path
            d="M-54,-90 L0,-118"
            stroke={p.rim}
            strokeWidth="1.6"
            fill="none"
            opacity="0.55"
          />
          <line
            x1="-36"
            y1="-93"
            x2="-36"
            y2="-56"
            stroke={p.rim}
            strokeWidth="1.2"
            opacity="0.45"
          />

          {[-26, -12, 2, 16].map((wx) => (
            <g key={wx}>
              <rect
                x={wx}
                y="-85"
                width="10"
                height="18"
                rx="1"
                style={{ fill: p.window }}
              />
              <line
                x1={wx + 5}
                y1="-85"
                x2={wx + 5}
                y2="-67"
                stroke={p.tower}
                strokeWidth="1.2"
              />
              <line
                x1={wx}
                y1="-76"
                x2={wx + 10}
                y2="-76"
                stroke={p.tower}
                strokeWidth="1.1"
              />
            </g>
          ))}

          <path d="M-54,-90 L0,-118 L54,-90 L47,-86 L0,-110 L-47,-86 Z" style={{ fill: p.tower }} />
          <path d="M-47,-90 L0,-112 L47,-90 Z" style={{ fill: p.tower }} opacity="0.92" />
          <line x1="0" y1="-116" x2="0" y2="-134" stroke={p.tower} strokeWidth="2" />
          <circle cx="0" cy="-134" r="2.2" style={{ fill: p.window }} />

          {p.windowGlow && (
            <g style={{ mixBlendMode: "screen" }} pointerEvents="none">
              <defs>
                <linearGradient id="spill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffc766" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#ffc766" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Soft light falling from the cabin */}
              <ellipse cx="0" cy="-30" rx="52" ry="55" fill="url(#winGlow)" opacity="0.3" style={{ filter: "blur(10px)" }} />

              {/* Close halo around the windows */}
              <ellipse cx="0" cy="-76" rx="48" ry="26" fill="url(#winGlow)" />

              {/* Brighter panes */}
              {[-26, -12, 2, 16].map((x) => (
                <rect key={x} x={x + 1} y="-84" width="8" height="16" fill="#ffd27a" opacity="0.45" />
              ))}
            </g>
          )}
        </g>

        <path d={RIDGE_NEAR} style={{ fill: p.ridges[3] }} transform="translate(0 52)" />

        <g style={{ fill: p.ridges[3] }} opacity="0.95">
          {TREES_MID_BAND.map((t, i) => (
            <path
              key={i}
              d={t.slim ? PINE_SLIM : PINE_FULL}
              transform={`translate(${t.x} ${t.y}) skewX(${t.lean}) scale(${t.sx} ${t.sy})`}
            />
          ))}
        </g>

        <g style={{ fill: p.trees }}>
          {TREES_NEAR.map((t, i) => (
            <path
              key={i}
              d={t.slim ? PINE_SLIM : PINE_FULL}
              transform={`translate(${t.x} ${t.y}) skewX(${t.lean}) scale(${t.sx} ${t.sy})`}
            />
          ))}
        </g>

        {p.fireflies && (
          <g filter="url(#fireflyGlow)">
            {FIREFLIES.map((f, i) => (
              <circle
                key={i}
                cx={f.x + f.dx}
                cy={f.y + f.dy}
                r={f.r}
                fill={p.fireflyColor}
                opacity={phase === "night" ? f.opacity : f.opacity * 0.65}
              />
            ))}
          </g>
        )}

        <rect x="-80" y="485" width="1600" height="55" style={{ fill: p.trees }} />
      </svg>

      <div className="header-scrim" />
    </div>
  );
}