import sqlite3

import matplotlib.pyplot as plt
import pandas as pd
from sklearn.metrics import accuracy_score, f1_score

# 1. Load the data
con = sqlite3.connect("data/FPA_FOD_20170508.sqlite")

query = """
SELECT FIRE_YEAR, DISCOVERY_DOY, DISCOVERY_TIME, STATE,
       LATITUDE, LONGITUDE, STAT_CAUSE_DESCR
FROM Fires
"""
df = pd.read_sql_query(query, con)
con.close()

print(df.shape)
print(df["STAT_CAUSE_DESCR"].value_counts())
print(df.isna().mean())

# 2. Remove fires without an identified cause
df = df[~df["STAT_CAUSE_DESCR"].isin(["Miscellaneous", "Missing/Undefined"])].copy()

# Merge the smaller causes into one group
other_human = ["Smoking", "Railroad", "Powerline", "Fireworks", "Structure"]
df["CAUSE"] = df["STAT_CAUSE_DESCR"].replace(other_human, "Other human")

print(len(df))
print(df["CAUSE"].value_counts(normalize=True).round(3))

# 3. Chart: causes by month
# Turn year + day of year into a month number (1-12)
dates = pd.to_datetime(
    df["FIRE_YEAR"] * 1000 + df["DISCOVERY_DOY"], format="%Y%j"
)
df["MONTH"] = dates.dt.month

counts = df.groupby(["MONTH", "CAUSE"]).size().unstack()

counts.plot(kind="bar", stacked=True, figsize=(11, 6), colormap="tab10")
plt.title("US wildfires by month and cause, 1992-2015")
plt.xlabel("Month")
plt.ylabel("Number of fires")
plt.tight_layout()
plt.savefig("causes_by_month.png", dpi=150)
plt.close()

# 4. Baseline: most common cause for each state and month
# Learn from older fires, check on later ones
train = df[df["FIRE_YEAR"] <= 2011]
valid = df[df["FIRE_YEAR"].isin([2012, 2013])]

lookup = (
    train.groupby(["STATE", "MONTH"])["CAUSE"]
    .agg(lambda s: s.mode()[0])
    .rename("PREDICTED")
)

result = valid.join(lookup, on=["STATE", "MONTH"])
# If a state and month never appeared in training, use the overall top cause
result["PREDICTED"] = result["PREDICTED"].fillna(train["CAUSE"].mode()[0])

print("Accuracy:", round(accuracy_score(result["CAUSE"], result["PREDICTED"]), 3))
print("Macro F1:", round(f1_score(result["CAUSE"], result["PREDICTED"], average="macro"), 3))