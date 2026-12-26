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