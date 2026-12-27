import json
import urllib.request
from itertools import combinations
from math import factorial

import numpy as np
import onnxruntime as ort
import pandas as pd

with open("server/model/meta.json", encoding="utf-8") as f:
    meta = json.load(f)
with open("server/model/background.json", encoding="utf-8") as f:
    background = np.array(json.load(f), dtype=np.float32)  # null becomes NaN
with open("server/model/calibration.json", encoding="utf-8") as f:
    calibration = json.load(f)

CAL_COEF = np.array(calibration["coef"], dtype=np.float32).T
CAL_INTERCEPT = np.array(calibration["intercept"], dtype=np.float32)

fire = {"latitude": 39.49, "longitude": -96.11, "state": "KS", "date": "2015-07-18", "hour": 18}

# 1. Ask the Node API
request = urllib.request.Request(
    "http://localhost:3001/predict",
    data=json.dumps({**fire, "explainCause": "Lightning"}).encode(),
    headers={"Content-Type": "application/json"},
)
node = json.load(urllib.request.urlopen(request))["explanation"]
node_values = {d["id"]: d["shap"] for d in node["drivers"]}

# 2. Build the same inputs in Python
date = pd.Timestamp(fire["date"])
cell = f"{int(fire['latitude'] // 0.5)}_{int(fire['longitude'] // 0.5)}"
instance = np.array(
    [
        fire["latitude"],
        fire["longitude"],
        meta["states"].index(fire["state"]),
        date.day_of_year,
        fire["hour"],
        date.day_of_week,
        *meta["cells"][cell],
    ],
    dtype=np.float32,
)

groups = {
    "location": [0, 1, 2],
    "season": [3],
    "hour": [4],
    "weekday": [5],
    "history": list(range(6, len(instance))),
}
session = ort.InferenceSession("server/model/model.onnx")
target = meta["classes"].index("Lightning")


def value(chosen):
    """Average calibrated probability when only the chosen groups come from this fire."""
    rows = background.copy()
    for name in chosen:
        rows[:, groups[name]] = instance[groups[name]]
    raw = session.run(None, {"input": rows})[1]
    scores = np.log(np.clip(raw, 1e-6, 1.0)) @ CAL_COEF + CAL_INTERCEPT
    shifted = scores - scores.max(axis=1, keepdims=True)
    exp = np.exp(shifted)
    probs = exp / exp.sum(axis=1, keepdims=True)
    return float(probs[:, target].mean())


# 3. Exact Shapley values
n = len(groups)
print(f"{'group':<10}{'Python':>9}{'Node':>9}")
for name in groups:
    others = [g for g in groups if g != name]
    total = 0.0
    for size in range(n):
        weight = factorial(size) * factorial(n - size - 1) / factorial(n)
        for subset in combinations(others, size):
            total += weight * (value([*subset, name]) - value(subset))
    print(f"{name:<10}{total:>9.4f}{node_values[name]:>9.4f}")