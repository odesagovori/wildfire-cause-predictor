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