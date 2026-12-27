import json
import os
import time
import urllib.request

import lightgbm as lgb
import numpy as np
import pandas as pd
from sklearn.metrics import accuracy_score, log_loss

fires = pd.read_csv("data/weather_sample.csv")
CACHE = "data/weather_cache.json"
cache = json.load(open(CACHE)) if os.path.exists(CACHE) else {}


def get_weather(lat, lon, date):
    start = (date - pd.Timedelta(days=7)).date()
    end = (date - pd.Timedelta(days=1)).date()
    url = (
        "https://archive-api.open-meteo.com/v1/archive"
        f"?latitude={lat:.3f}&longitude={lon:.3f}&start_date={start}&end_date={end}"
        "&daily=temperature_2m_max,precipitation_sum,wind_speed_10m_max&timezone=auto"
    )
    for attempt in range(5):
        try:
            with urllib.request.urlopen(url, timeout=30) as response:
                return json.load(response)["daily"]
        except Exception as error:
            print("Waiting a minute after:", error)
            time.sleep(60)
    raise SystemExit("Still failing. Run the script again later; progress is saved.")


rows = []
for i, fire in enumerate(fires.itertuples()):
    date = pd.Timestamp(year=int(fire.FIRE_YEAR), month=1, day=1) + pd.Timedelta(
        days=int(fire.DISCOVERY_DOY) - 1
    )
    key = f"{fire.LATITUDE:.3f},{fire.LONGITUDE:.3f},{date.date()}"
    if key not in cache:
        cache[key] = get_weather(fire.LATITUDE, fire.LONGITUDE, date)
        time.sleep(0.2)
        if len(cache) % 100 == 0:
            json.dump(cache, open(CACHE, "w"))
            print(f"{i + 1} of {len(fires)} fires")

    daily = {k: np.array(v, dtype=float) for k, v in cache[key].items() if k != "time"}
    rows.append({
        "TEMP_WEEK": daily["temperature_2m_max"].mean(),
        "TEMP_YESTERDAY": daily["temperature_2m_max"][-1],
        "RAIN_WEEK": daily["precipitation_sum"].sum(),
        "WIND_YESTERDAY": daily["wind_speed_10m_max"][-1],
    })
json.dump(cache, open(CACHE, "w"))

weather = pd.DataFrame(rows)
fires = pd.concat([fires, weather], axis=1)
train = fires[fires["SPLIT"] == "train"]
valid = fires[fires["SPLIT"] == "valid"]
base = [c for c in fires.columns
        if c not in ["CAUSE", "FIRE_YEAR", "SPLIT", *weather.columns]]

losses = {}
for name, features in [("Without weather", base), ("With weather", base + list(weather.columns))]:
    model = lgb.LGBMClassifier(n_estimators=200, learning_rate=0.02, num_leaves=15, verbose=-1)
    model.fit(train[features], train["CAUSE"])
    probs = model.predict_proba(valid[features])
    order = list(model.classes_)
    predicted = model.classes_[probs.argmax(axis=1)]
    picked = probs[np.arange(len(valid)), [order.index(c) for c in valid["CAUSE"]]]
    losses[name] = -np.log(np.clip(picked, 1e-12, 1))
    print(f"{name:<16} accuracy {accuracy_score(valid['CAUSE'], predicted):.3f}"
          f"  log loss {log_loss(valid['CAUSE'], probs, labels=order):.3f}")

# Is the difference bigger than luck?
gain = losses["Without weather"] - losses["With weather"]
rng = np.random.default_rng(1)
samples = [rng.choice(gain, len(gain)).mean() for _ in range(2000)]
low, high = np.percentile(samples, [2.5, 97.5])
print(f"Log loss gain: {gain.mean():.3f} (95% range {low:.3f} to {high:.3f})")