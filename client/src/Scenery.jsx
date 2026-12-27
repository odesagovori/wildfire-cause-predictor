// Firewatch-inspired alpine panorama with layered, fuller conifer crowns,
// craggy lit/shadow mountains, atmospheric haze, and architectural lookout tower.
const SKIES = {
  dawn: {
    sky: "from-[#12162e] via-[#8f3f63] to-[#f7bc86]",
    orb: "bg-amber-100 top-[30%]",
    peakLit: "#9e728b",
    peakShade: "#3d2f54",
    ridgeFar: "#6b385f",
    ridgeFarLit: "#c46b78",
    ridgeMid: "#3c2142",
    ridgeMidLit: "#73395a",
    treesFar: "#2b1633",
    treesFarLit: "#4d2754",
    treesMid: "#190c21",
    treesMidLit: "#33183d",
    treesNear: "#0e0714",
    treesNearLit: "#21102b",
    fog: "#f5aa84",
    towerWood: "#241626",
    towerTrim: "#4a2c3d",
    windowGlow: "#ffd98a",
  },
  day: {
    sky: "from-[#0a5296] via-[#278cd1] to-[#c7e6f5]",
    orb: "bg-amber-50 top-[14%]",
    peakLit: "#8cb7cf",
    peakShade: "#3d6b8a",
    ridgeFar: "#386b82",
    ridgeFarLit: "#6ba0b3",
    ridgeMid: "#224a59",
    ridgeMidLit: "#42737d",
    treesFar: "#1a3c45",
    treesFarLit: "#2e636e",
    treesMid: "#102830",
    treesMidLit: "#1f4752",
    treesNear: "#09191f",
    treesNearLit: "#15303a",
    fog: "#d8eef5",
    towerWood: "#1e3640",
    towerTrim: "#5d7d8c",
    windowGlow: "#fff4c2",
  },
  dusk: {
    sky: "from-[#110f29] via-[#752154] to-[#f08341]",
    orb: "bg-amber-200 top-[28%]",
    peakLit: "#a6597f",
    peakShade: "#2f2c63",
    ridgeFar: "#692052",
    ridgeFarLit: "#c44b68",
    ridgeMid: "#351136",
    ridgeMidLit: "#752550",
    treesFar: "#210b29",
    treesFarLit: "#42174d",
    treesMid: "#13061a",
    treesMidLit: "#2b0d36",
    treesNear: "#0b0410",
    treesNearLit: "#1c0924",
    fog: "#f08a56",
    towerWood: "#1f0e21",
    towerTrim: "#5c2747",
    windowGlow: "#ffbe4a",
  },
  night: {
    sky: "from-[#050a14] via-[#0c1d30] to-[#1a3e4d]",
    orb: "bg-slate-100 top-[15%]",
    peakLit: "#2f5370",
    peakShade: "#112236",
    ridgeFar: "#152b40",
    ridgeFarLit: "#274a66",
    ridgeMid: "#0c1b29",
    ridgeMidLit: "#173147",
    treesFar: "#091521",
    treesFarLit: "#152b3d",
    treesMid: "#050d16",
    treesMidLit: "#0f2030",
    treesNear: "#03080e",
    treesNearLit: "#0a1724",
    fog: "#2c5a6e",
    towerWood: "#0b1420",
    towerTrim: "#28445c",
    windowGlow: "#ffd670",
  },
};

export const FRONT = "#090d16";

function rand(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

// Draws a fuller conifer with notched, irregular needle clusters and slight trunk gaps.
function pineTree(cx, baseY, height, spread, seed) {
  const trunkW = Math.max(1.6, spread * 0.08);
  const topY = baseY - height;
  const tiers = 7 + Math.floor(rand(seed + 1) * 3);

  let d = `M${(cx - trunkW * 0.45).toFixed(1)} ${baseY.toFixed(1)} `;
  d += `L${(cx - trunkW * 0.25).toFixed(1)} ${(topY + height * 0.14).toFixed(1)} `;
  d += `L${(cx + trunkW * 0.25).toFixed(1)} ${(topY + height * 0.14).toFixed(1)} `;
  d += `L${(cx + trunkW * 0.45).toFixed(1)} ${baseY.toFixed(1)} Z `;

  // Crown spire
  d += `M${cx.toFixed(1)} ${topY.toFixed(1)} `;
  d += `L${(cx - spread * 0.16).toFixed(1)} ${(topY + height * 0.18).toFixed(1)} `;
  d += `L${(cx + spread * 0.16).toFixed(1)} ${(topY + height * 0.18).toFixed(1)} Z `;

  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const yAnchor = topY + height * (0.14 + t * 0.74);
    const rL = rand(seed * 17 + i * 3);
    const rR = rand(seed * 29 + i * 5);

    const spanL = spread * (0.22 + Math.pow(t, 0.85) * 0.78) * (0.76 + rL * 0.46);
    const spanR = spread * (0.22 + Math.pow(t, 0.85) * 0.78) * (0.76 + rR * 0.46);
    const droopL = height * (0.045 + t * 0.045) * (0.8 + rL * 0.4);
    const droopR = height * (0.045 + t * 0.045) * (0.8 + rR * 0.4);
    const tierH = height * (0.12 + (1 - t) * 0.05);

    // Left bough cluster (2 jagged sub-tips)
    d += `M${(cx - trunkW * 0.2).toFixed(1)} ${(yAnchor - tierH * 0.45).toFixed(1)} `;
    d += `Q${(cx - spanL * 0.55).toFixed(1)} ${(yAnchor + droopL * 0.25).toFixed(1)} ${(cx - spanL).toFixed(1)} ${(yAnchor + droopL).toFixed(1)} `;
    d += `L${(cx - spanL * 0.62).toFixed(1)} ${(yAnchor + droopL * 0.88).toFixed(1)} `;
    d += `L${(cx - spanL * 0.78).toFixed(1)} ${(yAnchor + droopL * 1.25).toFixed(1)} `;
    d += `L${(cx - trunkW * 0.2).toFixed(1)} ${(yAnchor + droopL * 0.75).toFixed(1)} Z `;

    // Right bough cluster (2 jagged sub-tips)
    d += `M${(cx + trunkW * 0.2).toFixed(1)} ${(yAnchor - tierH * 0.45).toFixed(1)} `;
    d += `Q${(cx + spanR * 0.55).toFixed(1)} ${(yAnchor + droopR * 0.25).toFixed(1)} ${(cx + spanR).toFixed(1)} ${(yAnchor + droopR).toFixed(1)} `;
    d += `L${(cx + spanR * 0.62).toFixed(1)} ${(yAnchor + droopR * 0.88).toFixed(1)} `;
    d += `L${(cx + spanR * 0.78).toFixed(1)} ${(yAnchor + droopR * 1.25).toFixed(1)} `;
    d += `L${(cx + trunkW * 0.2).toFixed(1)} ${(yAnchor + droopR * 0.75).toFixed(1)} Z `;
  }

  return d;
}

function ForestBand({
  base,
  count,
  minH,
  maxH,
  minW,
  maxW,
  seed,
  shadeColor,
  litColor,
  slope = 0,
}) {
  let basePath = `M0 480 V${base + 26} `;
  for (let x = 0; x <= 1440; x += 48) {
    const hill = Math.sin((x / 1440) * Math.PI * 2 + seed) * slope;
    basePath += `L${x} ${(base + hill + 12).toFixed(1)} `;
  }
  basePath += `V480 Z `;

  let shadeTrees = "";
  let litTrees = "";

  for (let i = 0; i < count; i++) {
    const r = rand(seed * 100 + i);
    const cx = (i / Math.max(1, count - 1)) * 1500 - 30 + (r - 0.5) * 28;
    const hill = Math.sin((cx / 1440) * Math.PI * 2 + seed) * slope;
    const h = minH + rand(seed * 200 + i) * (maxH - minH);
    const w = minW + rand(seed * 300 + i) * (maxW - minW);
    const y = base + hill + 18;

    const treePath = pineTree(cx, y, h, w, seed * 50 + i);
    if (i % 3 === 0 && litColor) {
      litTrees += treePath;
    } else {
      shadeTrees += treePath;
    }
  }

  return (
    <g>
      <path d={basePath} fill={shadeColor} />
      <path d={shadeTrees} fill={shadeColor} />
      {litColor && <path d={litTrees} fill={litColor} opacity="0.55" />}
    </g>
  );
}

function Birds() {
  const flock = [
    [680, 142, 1.05],
    [708, 128, 0.9],
    [734, 146, 0.85],
    [758, 122, 0.72],
    [784, 136, 0.68],
    [806, 118, 0.56],
    [830, 128, 0.48],
  ];
  return (
    <g fill="none" stroke={FRONT} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" opacity="0.72">
      {flock.map(([x, y, s], i) => (
        <path
          key={i}
          d={`M${x - 10 * s} ${y + 3 * s} Q${x - 4.5 * s} ${y - 6 * s} ${x} ${y} Q${x + 4.5 * s} ${y - 6 * s} ${x + 10 * s} ${y + 3 * s}`}
        />
      ))}
    </g>
  );
}

export default function Scenery({ time }) {
  const p = SKIES[time] || SKIES.dusk;

  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
      {Object.entries(SKIES).map(([name, s]) => (
        <div
          key={name}
          className={`absolute inset-0 bg-gradient-to-b ${s.sky} transition-opacity duration-1000 ${
            name === time ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}

      {(time === "night" || time === "dawn" || time === "dusk") &&
        Array.from({ length: 75 }, (_, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-amber-50 animate-pulse"
            style={{
              width: `${i % 4 === 0 ? 2.6 : 1.4}px`,
              height: `${i % 4 === 0 ? 2.6 : 1.4}px`,
              left: `${(i * 47) % 100}%`,
              top: `${(i * 19) % 46}%`,
              opacity: time === "night" ? 0.85 : 0.3,
              animationDelay: `${(i % 9) * 0.4}s`,
            }}
          />
        ))}

      <div
        className={`absolute right-[21%] size-20 rounded-full shadow-[0_0_150px_50px_rgb(255_220_160/0.45)] transition-all duration-1000 md:size-28 ${p.orb}`}
      />

      {[
        { top: "9%", w: "w-[22rem]", h: "h-14", dur: 110, delay: -14, op: "opacity-30" },
        { top: "18%", w: "w-[30rem]", h: "h-16", dur: 140, delay: -58, op: "opacity-25" },
        { top: "26%", w: "w-[18rem]", h: "h-10", dur: 95, delay: -34, op: "opacity-25" },
      ].map((c, i) => (
        <div
          key={i}
          className={`animate-drift absolute left-0 rounded-full bg-amber-50/40 blur-2xl ${c.w} ${c.h} ${c.op}`}
          style={{ animationDuration: `${c.dur}s`, animationDelay: `${c.delay}s`, top: c.top }}
        />
      ))}

      <svg viewBox="0 0 1440 480" preserveAspectRatio="xMidYMax slice" className="absolute bottom-0 h-[88%] w-full">
        <defs>
          <linearGradient id="mistHigh" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.fog} stopOpacity="0" />
            <stop offset="70%" stopColor={p.fog} stopOpacity="0.32" />
            <stop offset="100%" stopColor={p.fog} stopOpacity="0.58" />
          </linearGradient>
          <linearGradient id="mistLow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.fog} stopOpacity="0" />
            <stop offset="65%" stopColor={FRONT} stopOpacity="0.45" />
            <stop offset="100%" stopColor={FRONT} stopOpacity="0.92" />
          </linearGradient>
          <radialGradient id="towerGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={p.windowGlow} stopOpacity="0.9" />
            <stop offset="45%" stopColor={p.windowGlow} stopOpacity="0.28" />
            <stop offset="100%" stopColor={p.windowGlow} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Distant faceted alpine peaks */}
        <path fill={p.peakShade} d="M0 320 L95 215 L165 242 L265 150 L370 232 L465 190 L555 320 Z" />
        <path fill={p.peakLit} d="M265 150 L318 192 L292 225 L340 245 L370 232 Z" opacity="0.85" />
        <path fill={p.peakLit} d="M95 215 L138 232 L120 265 L165 242 Z" opacity="0.7" />

        <path fill={p.peakShade} d="M495 330 L620 148 L675 182 L755 68 L845 178 L925 142 L1060 330 Z" />
        <path fill={p.peakLit} d="M755 68 L792 142 L768 175 L820 205 L845 178 Z" opacity="0.92" />
        <path fill={p.peakLit} d="M620 148 L652 178 L636 218 L675 182 Z" opacity="0.65" />
        <path fill={p.peakLit} d="M925 142 L982 222 L955 245 L1015 270 L1060 330 Z" opacity="0.75" />

        <path fill={p.peakShade} d="M995 330 L1135 158 L1215 195 L1310 118 L1440 225 V330 Z" />
        <path fill={p.peakLit} d="M1310 118 L1375 175 L1342 208 L1440 225 Z" opacity="0.85" />
        <path fill={p.peakLit} d="M1135 158 L1182 185 L1164 222 L1215 195 Z" opacity="0.65" />

        <rect x="0" y="140" width="1440" height="190" fill="url(#mistHigh)" />

        {/* Midground ridges */}
        <path
          fill={p.ridgeFar}
          d="M0 350 L120 262 L245 305 L390 218 L525 288 L670 232 L815 292 L975 224 L1120 278 L1265 212 L1440 270 V480 H0 Z"
        />
        <path
          fill={p.ridgeFarLit}
          opacity="0.45"
          d="M390 218 L435 244 L415 275 L475 262 L525 288 Z M975 224 L1035 256 L1005 282 L1065 268 L1120 278 Z M1265 212 L1345 252 L1315 272 L1440 270 Z"
        />

        <path
          fill={p.ridgeMid}
          d="M0 375 L165 308 L345 352 L530 282 L715 344 L905 292 L1100 338 L1275 294 L1440 332 V480 H0 Z"
        />
        <path
          fill={p.ridgeMidLit}
          opacity="0.38"
          d="M530 282 L605 316 L580 342 L655 328 L715 344 Z M905 292 L985 322 L960 345 L1030 330 L1100 338 Z"
        />

        <rect x="0" y="255" width="1440" height="175" fill="url(#mistLow)" />

        <Birds />

        {/* Rising smoke plume */}
        <g opacity="0.65">
          {[0, 1, 2, 3, 4].map((i) => (
            <circle
              key={i}
              className="animate-smoke"
              style={{ animationDelay: `${i}s` }}
              cx="458"
              cy="288"
              r="11"
              fill="#f3e6d8"
            />
          ))}
        </g>

        {/* Multi-depth organic conifer forest */}
        <ForestBand
          base={364}
          count={95}
          minH={42}
          maxH={86}
          minW={22}
          maxW={38}
          seed={1.2}
          shadeColor={p.treesFar}
          litColor={p.treesFarLit}
          slope={16}
        />
        <ForestBand
          base={402}
          count={72}
          minH={60}
          maxH={122}
          minW={30}
          maxW={54}
          seed={3.7}
          shadeColor={p.treesMid}
          litColor={p.treesMidLit}
          slope={22}
        />

        {/* Powerline poles & sagging cables */}
        <g stroke={FRONT} fill="none" strokeLinecap="round">
          <path d="M905 445 L916 322 M904 334 L928 334 M906 346 L926 346" strokeWidth="3.5" />
          <path d="M998 440 L1007 346 M996 356 L1018 356" strokeWidth="3" />
          <path d="M916 334 Q960 374 1007 356" strokeWidth="1.5" opacity="0.82" />
          <path d="M1007 356 Q1058 378 1106 286" strokeWidth="1.5" opacity="0.82" />
        </g>

        {/* Firewatch lookout tower */}
        <g transform="translate(0, -14)">
          <ellipse cx="1142" cy="230" rx="92" ry="42" fill="url(#towerGlow)" />
          <path
            fill={p.towerWood}
            d="M1060 448 L1085 408 L1115 416 L1145 398 L1182 414 L1212 402 L1242 448 Z"
          />
          <g stroke={p.towerWood} strokeLinecap="round" fill="none">
            <path d="M1094 422 L1118 264" strokeWidth="7" />
            <path d="M1190 422 L1166 264" strokeWidth="7" />
            <path d="M1122 420 L1132 264" strokeWidth="4.5" opacity="0.7" />
            <path d="M1162 420 L1152 264" strokeWidth="4.5" opacity="0.7" />
          </g>
          <g stroke={p.towerWood} strokeWidth="3.5" strokeLinecap="round" fill="none">
            <line x1="1100" y1="382" x2="1184" y2="382" />
            <line x1="1106" y1="340" x2="1178" y2="340" />
            <line x1="1112" y1="300" x2="1172" y2="300" />
            <line x1="1096" y1="418" x2="1184" y2="382" />
            <line x1="1188" y1="418" x2="1100" y2="382" />
            <line x1="1100" y1="382" x2="1178" y2="340" />
            <line x1="1184" y1="382" x2="1106" y2="340" />
            <line x1="1106" y1="340" x2="1172" y2="300" />
            <line x1="1178" y1="340" x2="1112" y2="300" />
            <line x1="1112" y1="300" x2="1166" y2="264" />
            <line x1="1172" y1="300" x2="1118" y2="264" />
          </g>
          <g stroke={p.towerTrim} strokeWidth="2" strokeLinecap="round" opacity="0.8">
            <line x1="1104" y1="412" x2="1178" y2="384" />
            <line x1="1178" y1="384" x2="1112" y2="344" />
            <line x1="1112" y1="344" x2="1170" y2="304" />
            <line x1="1170" y1="304" x2="1126" y2="268" />
          </g>
          <rect x="1078" y="256" width="128" height="9" rx="1.5" fill={p.towerWood} />
          <line x1="1078" y1="256" x2="1206" y2="256" stroke={p.towerTrim} strokeWidth="1.5" />
          <g stroke={p.towerWood} strokeWidth="2">
            <line x1="1080" y1="242" x2="1204" y2="242" />
            {[1082, 1094, 1106, 1118, 1130, 1142, 1154, 1166, 1178, 1190, 1202].map((rx) => (
              <line key={rx} x1={rx} y1="242" x2={rx} y2="256" strokeWidth="1.5" />
            ))}
          </g>
          <rect x="1102" y="212" width="80" height="44" fill={p.towerWood} />
          <g fill={p.windowGlow} className="animate-pulse">
            <rect x="1106" y="218" width="14" height="20" rx="1" />
            <rect x="1123" y="218" width="16" height="20" rx="1" />
            <rect x="1142" y="218" width="16" height="20" rx="1" />
            <rect x="1161" y="218" width="17" height="20" rx="1" />
          </g>
          <g stroke={p.towerWood} strokeWidth="1.4" opacity="0.85">
            <line x1="1106" y1="228" x2="1178" y2="228" />
          </g>
          <path d="M1082 214 L1142 182 L1202 214 Z" fill={p.towerWood} />
          <line x1="1082" y1="214" x2="1202" y2="214" stroke={p.towerTrim} strokeWidth="2" />
          <rect x="1168" y="186" width="6" height="16" fill={p.towerWood} />
          <line x1="1142" y1="162" x2="1142" y2="183" stroke={p.towerWood} strokeWidth="2.5" />
          <line x1="1136" y1="170" x2="1148" y2="170" stroke={p.towerWood} strokeWidth="1.8" />
        </g>

        {/* Foreground silhouette conifers */}
        <ForestBand
          base={450}
          count={48}
          minH={74}
          maxH={154}
          minW={42}
          maxW={76}
          seed={8.4}
          shadeColor={p.treesNear}
          litColor={p.treesNearLit}
          slope={18}
        />
        <rect x="0" y="458" width="1440" height="22" fill={FRONT} />
      </svg>
    </div>
  );
}