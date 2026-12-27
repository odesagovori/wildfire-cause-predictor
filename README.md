# Wildfire Cause Predictor

A Firewatch-inspired lookout desk web app for estimating the most likely cause of a US wildfire from location, date, and optional discovery hour, with grouped Kernel SHAP explanations.

## Overview

- **Dataset:** 1.88 Million US Wildfires (`FPA_FOD_20170508.sqlite`, 1992–2015, public domain).
- **Target groups:** `Miscellaneous` and `Missing/Undefined` are excluded, and rarer causes are grouped into `Other human`, leaving **1,389,937 fires** across **7 identified causes** (`Debris Burning`, `Arson`, `Lightning`, `Equipment Use`, `Other human`, `Campfire`, `Children`).
- **Temporal split:**
  - Train: `<= 2011`
  - Validation: `2012–2013` (early stopping and error analysis)
  - Untouched test: `2014–2015` (**99,175 fires**)
- **Features:** `LATITUDE`, `LONGITUDE`, `STATE_CODE`, `DISCOVERY_DOY`, `HOUR` (nullable), `WEEKDAY`, and half-degree grid-cell historical cause shares (`NEAR_*`).

## Results (2014–2015 Holdout)

| Model | Accuracy | Macro F1 |
| --- | --- | --- |
| State + month baseline | 0.485 | 0.271 |
| LightGBM (exported to ONNX) | 0.548 | 0.383 |

## Explainability & Parity

- Grouped Kernel SHAP in `server/server.js` attributes probability shifts from a shared 64-row real training background (`server/model/background.json`) across five feature groups:
  - `Location & state`
  - `Day of year`
  - `Hour of day`
  - `Day of week`
  - `Nearby fire history`
- Kernel SHAP implemented in Node matched exact Shapley values computed in Python to four decimal places on a test case (`season`: `0.2644`, `hour`: `0.0751`, `weekday`: `-0.0007`, `history`: `0.1902`).

## Limitations & Per-Cause Weaknesses

- **Estimates, not proof:** Model outputs indicate likely historical cause patterns, not forensic ignition proof.
- **Calibration:** Multiclass probabilities are softmax model outputs and were not separately audited for calibration.
- **Class imbalance & fallbacks:** Strongest on seasonal/geographic signals such as `Lightning` and `Debris Burning`; weaker on `Children`, `Campfire`, `Equipment Use`, and `Other human`, where `Debris Burning` frequently acts as a fallback.
- **Feature impact:** `WEEKDAY` was tested and kept minimal, though retained to preserve the training schema.
- **No live weather yet:** Historical weather (e.g., Open-Meteo) is out of scope for v1.

## Architecture

- `train.py` — Data prep, LightGBM training, `server/model/model.onnx` + `meta.json` export, and `server/model/background.json` sampling.
- `check_shap.py` — Local parity check comparing Node/Kernel SHAP values against Python Shapley calculations.
- `server/server.js` — Express + `onnxruntime-node` API (`POST /predict`) and static `client/dist` serving.
- `client/` — React + Vite + Tailwind CSS + Leaflet (`d3-geo` state lookup) with a 5-phase lookout scene (`src/Scene.jsx`).

## Local Development & Build

```bash
# 1. Build the React client
cd client
npm install
npm run build

# 2. Start the server (serves /predict and client/dist)
cd ../server
npm install
node server.js