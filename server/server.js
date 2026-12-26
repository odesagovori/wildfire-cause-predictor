const express = require("express");
const ort = require("onnxruntime-node");
const path = require("path");
const meta = require("./model/meta.json");

const app = express();
app.use(express.json());

// Build the inputs in the same order as in train.py
function buildFeatures({ latitude, longitude, state, date, hour }) {
  const day = new Date(date); // "2015-07-18"
  const yearStart = Date.UTC(day.getUTCFullYear(), 0, 1);
  const dayOfYear = Math.floor((day - yearStart) / 86400000) + 1;
  const weekday = (day.getUTCDay() + 6) % 7; // 0 = Monday, like pandas

  const cell =
    Math.floor(latitude / meta.cellSize) + "_" + Math.floor(longitude / meta.cellSize);
  const near = meta.cells[cell] ?? meta.classes.map(() => NaN);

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

    const values = Float32Array.from(buildFeatures(input));
    const tensor = new ort.Tensor("float32", values, [1, values.length]);
    const output = await session.run({ input: tensor });
    const probabilities = output[session.outputNames[1]].data;

    const causes = meta.classes
      .map((cause, i) => ({ cause, probability: probabilities[i] }))
      .sort((a, b) => b.probability - a.probability);

    res.json({ causes });
  });

  app.listen(3001, () => console.log("API running on http://localhost:3001"));
}

start();