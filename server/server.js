const express = require("express");
const ort = require("onnxruntime-node");
const path = require("path");
const meta = require("./model/meta.json");
const calibration = require("./model/calibration.json");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "client", "dist")));

const FEATURE_GROUPS = [
  { id: "location", label: "Location & state", indices: [0, 1, 2] },
  { id: "season", label: "Day of year", indices: [3] },
  { id: "hour", label: "Hour of day", indices: [4] },
  { id: "weekday", label: "Day of week", indices: [5] },
  {
    id: "history",
    label: "Nearby fire history",
    indices: Array.from({ length: meta.classes.length }, (_, i) => 6 + i),
  },
];

// Build the inputs in the same order as in train.py
function buildFeatures({ latitude, longitude, state, date, hour }) {
  const day = new Date(date); // "2015-07-18"
  const yearStart = Date.UTC(day.getUTCFullYear(), 0, 1);
  const dayOfYear = Math.floor((day - yearStart) / 86400000) + 1;
  const weekday = (day.getUTCDay() + 6) % 7; // 0 = Monday, like pandas

  const cell =
    Math.floor(latitude / meta.cellSize) + "_" + Math.floor(longitude / meta.cellSize);
  const near = meta.cells?.[cell] ?? meta.classes.map(() => NaN);

  return [
    latitude,
    longitude,
    meta.states.indexOf(state),
    dayOfYear,
    hour ?? NaN, // unknown time
    weekday,
    ...near,
  ];
}

// Real training rows exported by train.py (null means a missing value)
const background = require("./model/background.json").map((row) =>
  row.map((v) => v ?? NaN)
);

// Same correction as in train.py: weighted log probabilities, then softmax
function calibrate(probs) {
  const logs = Array.from(probs, (p) => Math.log(Math.min(1, Math.max(p, 1e-6))));
  const scores = calibration.coef.map((weights, k) =>
    weights.reduce((sum, w, i) => sum + w * logs[i], calibration.intercept[k])
  );
  const max = Math.max(...scores);
  const exp = scores.map((s) => Math.exp(s - max));
  const total = exp.reduce((a, b) => a + b, 0);
  return exp.map((e) => e / total);
}

function nChooseK(n, k) {
  if (k < 0 || k > n) return 0;
  let num = 1;
  let den = 1;
  for (let i = 1; i <= k; i++) {
    num *= n - (k - i);
    den *= i;
  }
  return num / den;
}

function kernelWeight(m, s) {
  if (s <= 0 || s >= m) return 0;
  const comb = nChooseK(m, s);
  return (m - 1) / (comb * s * (m - s));
}

// Solve (X^T W X) beta = X^T W y via Gaussian elimination with partial pivoting
function solveLinearSystem(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(M[row][col]) > Math.abs(M[pivot][col])) pivot = row;
    }
    [M[col], M[pivot]] = [M[pivot], M[col]];
    const diag = M[col][col];
    if (Math.abs(diag) < 1e-9) continue;

    for (let j = col; j <= n; j++) M[col][j] /= diag;
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = M[row][col];
      for (let j = col; j <= n; j++) M[row][j] -= factor * M[col][j];
    }
  }
  return M.map((row) => (Number.isFinite(row[n]) ? row[n] : 0));
}

async function runBatchProbs(session, rows) {
  const width = rows[0].length;
  const flat = new Float32Array(rows.length * width);
  rows.forEach((row, r) => flat.set(row, r * width));
  const tensor = new ort.Tensor("float32", flat, [rows.length, width]);
  const output = await session.run({ input: tensor });
  const raw = output[session.outputNames[1]].data;
  const n = meta.classes.length;
  return rows.flatMap((_, r) => calibrate(raw.subarray(r * n, (r + 1) * n)));
}

async function explainGroupedKernelShap(session, instance, targetClassIdx) {
  const m = FEATURE_GROUPS.length;
  const bgRows = background;
  const bgProbs = await runBatchProbs(session, bgRows);
  const numClasses = meta.classes.length;

  let baseValue = 0;
  for (let r = 0; r < bgRows.length; r++) {
    baseValue += bgProbs[r * numClasses + targetClassIdx];
  }
  baseValue /= bgRows.length;

  const fullProbs = await runBatchProbs(session, [instance]);
  const predictedValue = fullProbs[targetClassIdx];

  // Include all non-trivial subsets for m=5 (30 coalitions) + weighted sampling
  const coalitions = [];
  for (let mask = 1; mask < (1 << m) - 1; mask++) {
    const bits = Array.from({ length: m }, (_, i) => ((mask >> i) & 1 ? 1 : 0));
    const s = bits.reduce((a, b) => a + b, 0);
    coalitions.push({ bits, weight: kernelWeight(m, s) });
  }

  // Build masked evaluation batch: for each coalition, average across a small background sample
  const bgSample = bgRows; // same rows as the baseline
  const batchRows = [];
  const coalitionMeta = [];

  for (const c of coalitions) {
    const startIdx = batchRows.length;
    for (const bg of bgSample) {
      const row = [...bg];
      for (let g = 0; g < m; g++) {
        if (c.bits[g]) {
          for (const idx of FEATURE_GROUPS[g].indices) {
            row[idx] = instance[idx];
          }
        }
      }
      batchRows.push(row);
    }
    coalitionMeta.push({ ...c, startIdx, count: bgSample.length });
  }

  const batchProbs = await runBatchProbs(session, batchRows);

  // Constrained least squares with sum(phi) = predictedValue - baseValue
  // Parameterize phi[m-1] = delta - sum_{i<m-1} phi[i]
  const delta = predictedValue - baseValue;
  const k = m - 1;
  const XTWX = Array.from({ length: k }, () => Array(k).fill(0));
  const XTWy = Array(k).fill(0);

  for (const cm of coalitionMeta) {
    let meanProb = 0;
    for (let j = 0; j < cm.count; j++) {
      meanProb += batchProbs[(cm.startIdx + j) * numClasses + targetClassIdx];
    }
    meanProb /= cm.count;

    const yAdj = meanProb - baseValue - cm.bits[k] * delta;
    const xAdj = cm.bits.slice(0, k).map((b) => b - cm.bits[k]);
    const w = cm.weight;

    for (let r = 0; r < k; r++) {
      XTWy[r] += w * xAdj[r] * yAdj;
      for (let c = 0; c < k; c++) {
        XTWX[r][c] += w * xAdj[r] * xAdj[c];
      }
    }
  }

  const phiHead = solveLinearSystem(XTWX, XTWy);
  const phiTail = delta - phiHead.reduce((a, b) => a + b, 0);
  const phi = [...phiHead, phiTail];

  const drivers = FEATURE_GROUPS.map((g, i) => ({
    id: g.id,
    label: g.label,
    shap: Number(phi[i].toFixed(4)),
  })).sort((a, b) => Math.abs(b.shap) - Math.abs(a.shap));

  return {
    baseValue: Number(baseValue.toFixed(4)),
    predictedValue: Number(predictedValue.toFixed(4)),
    drivers,
  };
}

async function start() {
  const session = await ort.InferenceSession.create(
    path.join(__dirname, "model", "model.onnx")
  );

  app.post("/predict", async (req, res) => {
    const input = req.body ?? {};
    const valid =
      Number.isFinite(input.latitude) &&
      Number.isFinite(input.longitude) &&
      meta.states.includes(input.state) &&
      !Number.isNaN(Date.parse(input.date));

    if (!valid) {
      return res.status(400).json({ error: "Check latitude, longitude, state and date" });
    }

    const features = buildFeatures(input);
    const probabilities = await runBatchProbs(session, [features]);

    const causes = meta.classes
      .map((cause, i) => ({ cause, probability: probabilities[i] }))
      .sort((a, b) => b.probability - a.probability);

    const requestedCause =
      typeof input.explainCause === "string" ? input.explainCause : causes[0].cause;
    const targetIdx = Math.max(0, meta.classes.indexOf(requestedCause));

    const explanation = await explainGroupedKernelShap(session, features, targetIdx);

    res.json({
      causes,
      explainedCause: meta.classes[targetIdx],
      explanation,
    });
  });

  const PORT = process.env.PORT || 3001;
  app.listen(PORT, () => console.log(`API running on port ${PORT}`));
}

start();