import sqlite3

import lightgbm as lgb
import pandas as pd
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
)

# 1. Load the data
con = sqlite3.connect("data/FPA_FOD_20170508.sqlite")
df = pd.read_sql_query(
    """
    SELECT FIRE_YEAR, DISCOVERY_DOY, DISCOVERY_TIME, STATE,
           LATITUDE, LONGITUDE, STAT_CAUSE_DESCR
    FROM Fires
    """,
    con,
)
con.close()

# 2. Same cause groups as before
df = df[~df["STAT_CAUSE_DESCR"].isin(["Miscellaneous", "Missing/Undefined"])].copy()
other_human = ["Smoking", "Railroad", "Powerline", "Fireworks", "Structure"]
df["CAUSE"] = df["STAT_CAUSE_DESCR"].replace(other_human, "Other human")

# 3. Features
# "1430" becomes hour 14; missing times stay missing
df["HOUR"] = pd.to_numeric(df["DISCOVERY_TIME"], errors="coerce") // 100
# Turn each state into a number
states = sorted(df["STATE"].unique())
df["STATE_CODE"] = df["STATE"].map({s: i for i, s in enumerate(states)})
# Day of the week: 0 = Monday, 6 = Sunday
dates = pd.to_datetime(df["FIRE_YEAR"] * 1000 + df["DISCOVERY_DOY"], format="%Y%j")
df["WEEKDAY"] = dates.dt.dayofweek
# Put each fire in a half-degree map square
df["CELL"] = (
    (df["LATITUDE"] // 0.5).astype(int).astype(str)
    + "_"
    + (df["LONGITUDE"] // 0.5).astype(int).astype(str)
)

train = df[df["FIRE_YEAR"] <= 2011].copy()
valid = df[df["FIRE_YEAR"].isin([2012, 2013])].copy()

# Count causes per square, using training years only
onehot = pd.get_dummies(train["CAUSE"], dtype=int)
totals = onehot.groupby(train["CELL"]).sum()
by_year = onehot.groupby([train["CELL"], train["FIRE_YEAR"]]).sum()
near = ["NEAR_" + c.replace(" ", "_") for c in totals.columns]

# Training fires: leave out their own year
own_year = by_year.reindex(pd.MultiIndex.from_frame(train[["CELL", "FIRE_YEAR"]]))
train_counts = totals.reindex(train["CELL"]).to_numpy() - own_year.to_numpy()
valid_counts = totals.reindex(valid["CELL"]).to_numpy()

# Turn counts into shares
for data, values in [(train, train_counts), (valid, valid_counts)]:
    counts = pd.DataFrame(values, index=data.index, columns=near)
    data[near] = counts.div(counts.sum(axis=1), axis=0)

features = ["LATITUDE", "LONGITUDE", "STATE_CODE", "DISCOVERY_DOY", "HOUR", "WEEKDAY"] + near

# 4. Train, stopping when 2012-2013 stops improving
model = lgb.LGBMClassifier(n_estimators=1500, learning_rate=0.05, num_leaves=63)
model.fit(
    train[features],
    train["CAUSE"],
    eval_set=[(valid[features], valid["CAUSE"])],
    callbacks=[lgb.early_stopping(20), lgb.log_evaluation(20)],
)

# 5. Score
pred = model.predict(valid[features])
print("Accuracy:", round(accuracy_score(valid["CAUSE"], pred), 3))
print("Macro F1:", round(f1_score(valid["CAUSE"], pred, average="macro"), 3))
print("Trees used:", model.best_iteration_)

print(classification_report(valid["CAUSE"], pred, digits=2, zero_division=0))

# Each row is the true cause; the numbers show what was predicted (in %)
labels = model.classes_
table = confusion_matrix(valid["CAUSE"], pred, labels=labels, normalize="true")
print((pd.DataFrame(table, index=labels, columns=labels) * 100).round().astype(int).to_string())

# 6. Final test on 2014-2015
test = df[df["FIRE_YEAR"] >= 2014].copy()
test_counts = pd.DataFrame(
    totals.reindex(test["CELL"]).to_numpy(), index=test.index, columns=near
)
test[near] = test_counts.div(test_counts.sum(axis=1), axis=0)
test_pred = model.predict(test[features])

# Baseline on the same fires: top cause per state and month
train["MONTH"] = dates.loc[train.index].dt.month
test["MONTH"] = dates.loc[test.index].dt.month
lookup = (
    train.groupby(["STATE", "MONTH"])["CAUSE"]
    .agg(lambda s: s.mode()[0])
    .rename("BASE")
)
base = test.join(lookup, on=["STATE", "MONTH"])["BASE"]
base = base.fillna(train["CAUSE"].mode()[0])

print("\nFINAL TEST (2014-2015), fires:", len(test))
for name, p in [("Baseline", base), ("LightGBM", test_pred)]:
    print(
        name,
        "accuracy:", round(accuracy_score(test["CAUSE"], p), 3),
        "macro F1:", round(f1_score(test["CAUSE"], p, average="macro"), 3),
    )

# 7. Export for Node
import json
import os

import numpy as np
import onnxruntime as ort
from onnxmltools import convert_lightgbm
from onnxmltools.convert.common.data_types import FloatTensorType

os.makedirs("server/model", exist_ok=True)

onnx_model = convert_lightgbm(
    model,
    initial_types=[("input", FloatTensorType([None, len(features)]))],
    zipmap=False,
)
with open("server/model/model.onnx", "wb") as f:
    f.write(onnx_model.SerializeToString())

# Lookup file: everything Node needs to build the inputs
shares = totals.div(totals.sum(axis=1), axis=0).round(6)
meta = {
    "features": features,
    "classes": list(model.classes_),
    "states": states,
    "cellSize": 0.5,
    "cells": {cell: row.tolist() for cell, row in shares.iterrows()},
}
with open("server/model/meta.json", "w") as f:
    json.dump(meta, f)

# Check: do both models give the same probabilities?
sample = test[features].sample(1000, random_state=1)
session = ort.InferenceSession("server/model/model.onnx")
onnx_probs = session.run(None, {"input": sample.to_numpy(np.float32)})[1]
difference = np.abs(onnx_probs - model.predict_proba(sample))

print("\nONNX CHECK")
print("Largest difference:", round(float(difference.max()), 5))
print("Average difference:", round(float(difference.mean()), 6))

# 8. Real training rows used as the Kernel SHAP background
train[features].sample(64, random_state=1).to_json(
    "server/model/background.json", orient="values"
)

# 9. Calibration on the 2014-2015 test fires
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

probs = model.predict_proba(test[features])
truth = test["CAUSE"].to_numpy()

fig, axes = plt.subplots(2, 4, figsize=(14, 7))
print("\nCALIBRATION (average gap in percentage points)")

for i, (cause, ax) in enumerate(zip(model.classes_, axes.flat)):
    p = probs[:, i]
    happened = truth == cause
    bins = np.minimum((p * 10).astype(int), 9)

    said, real, gap = [], [], 0
    for b in range(10):
        inside = bins == b
        if not inside.any():
            continue
        difference = abs(p[inside].mean() - happened[inside].mean())
        gap += difference * inside.mean()
        if inside.sum() >= 100:  # too few fires give a noisy point
            said.append(p[inside].mean())
            real.append(happened[inside].mean())

    print(f"{cause:<16}{gap * 100:.1f}")
    ax.plot([0, 1], [0, 1], "--", color="gray")
    ax.plot(said, real, "o-", color="#c0502d")
    ax.set_title(cause)
    ax.set_xlabel("Model said")
    ax.set_ylabel("Actually happened")

axes.flat[-1].axis("off")
plt.tight_layout()
plt.savefig("calibration.png", dpi=150)
print("Saved calibration.png")

# 10. Try correcting the probabilities, fitted on 2012-2013 only
from sklearn.linear_model import LogisticRegression

def logs(data):
    return np.log(np.clip(model.predict_proba(data[features]), 1e-6, 1))

calibrator = LogisticRegression(C=10, max_iter=2000)
calibrator.fit(logs(valid), valid["CAUSE"])
fixed = calibrator.predict_proba(logs(test))

def gap(p, happened):
    bins = np.minimum((p * 10).astype(int), 9)
    return 100 * sum(
        abs(p[bins == b].mean() - happened[bins == b].mean()) * (bins == b).mean()
        for b in np.unique(bins)
    )

print("\nGAP          before   after")
for i, cause in enumerate(model.classes_):
    happened = truth == cause
    print(f"{cause:<16}{gap(probs[:, i], happened):>5.1f}{gap(fixed[:, i], happened):>8.1f}")

fixed_pred = calibrator.classes_[fixed.argmax(axis=1)]
print("Accuracy after:", round(accuracy_score(truth, fixed_pred), 3))
print("Macro F1 after:", round(f1_score(truth, fixed_pred, average="macro"), 3))

# 11. Sample of fires for the weather experiment
columns = features + ["CAUSE", "FIRE_YEAR"]
pd.concat([
    train[columns].sample(3000, random_state=7).assign(SPLIT="train"),
    valid[columns].sample(1000, random_state=7).assign(SPLIT="valid"),
]).to_csv("data/weather_sample.csv", index=False)
print("Saved data/weather_sample.csv")

# 12. Export the probability correction for Node
with open("server/model/calibration.json", "w") as f:
    json.dump({
        "coef": calibrator.coef_.tolist(),
        "intercept": calibrator.intercept_.tolist(),
    }, f)
print("Saved server/model/calibration.json")