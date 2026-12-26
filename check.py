import json

import numpy as np
import onnxruntime as ort
import pandas as pd

with open("server/model/meta.json") as f:
    meta = json.load(f)

# The same test fire you sent to Node
latitude, longitude, state, hour = 44.5, -110.0, "WY", 14
date = pd.Timestamp("2015-07-18")

cell = f"{int(latitude // 0.5)}_{int(longitude // 0.5)}"
values = [
    latitude,
    longitude,
    meta["states"].index(state),
    date.dayofyear,
    hour,
    date.dayofweek,
    *meta["cells"][cell],
]

session = ort.InferenceSession("server/model/model.onnx")
probs = session.run(None, {"input": np.array([values], dtype=np.float32)})[1][0]

for cause, p in sorted(zip(meta["classes"], probs), key=lambda x: -x[1]):
    print(f"{cause:<16}{p:.6f}")