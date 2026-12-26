import sqlite3
import pandas as pd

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

# Remove fires without an identified cause
df = df[~df["STAT_CAUSE_DESCR"].isin(["Miscellaneous", "Missing/Undefined"])].copy()

# Merge the smaller causes into one group
other_human = ["Smoking", "Railroad", "Powerline", "Fireworks", "Structure"]
df["CAUSE"] = df["STAT_CAUSE_DESCR"].replace(other_human, "Other human")

print(len(df))
print(df["CAUSE"].value_counts(normalize=True).round(3))

import matplotlib.pyplot as plt

# Turn year + day of year into a month number (1-12)
dates = pd.to_datetime(
    df["FIRE_YEAR"] * 1000 + df["DISCOVERY_DOY"], format="%Y%j"
)
df["MONTH"] = dates.dt.month

# Count fires for each month and cause
counts = df.groupby(["MONTH", "CAUSE"]).size().unstack()

counts.plot(kind="bar", stacked=True, figsize=(11, 6), colormap="tab10")
plt.title("US wildfires by month and cause, 1992-2015")
plt.xlabel("Month")
plt.ylabel("Number of fires")
plt.tight_layout()
plt.savefig("causes_by_month.png", dpi=150)
plt.show()