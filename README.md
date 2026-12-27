# Wildfire Cause Predictor

Firewatch-inspired lookout desk for estimating US wildfire causes from location, date, and discovery hour.

## Data & Split
- Source: 1.88M US Wildfires (`FPA_FOD_20170508.sqlite`, 1992–2015), filtered to 7 identified cause groups (1,389,937 rows; `Miscellaneous` and `Missing/Undefined` excluded)[cite: 22, 28, 30, 35].
- Temporal split: Train `<= 2011`, validation `2012–2013`, untouched test `2014–2015` (99,175 fires)[cite: 35, 60, 62].

## Results (2014–2015 Holdout)
- State + month baseline: **0.485 accuracy**, **0.271 macro F1**[cite: 62].
- LightGBM (exported to ONNX): **0.548 accuracy**, **0.383 macro F1**[cite: 62, 64].
- Limitations: Estimate only (not proof); independent calibrated probabilities per cause; `WEEKDAY` tested and kept minimal[cite: 47, 62].

## Explainability
- Grouped Kernel SHAP in `server/server.js` attributes probability shifts from the background baseline to `Location & state`, `Day of year`, `Hour of day`, `Day of week`, and `Nearby fire history`[cite: 15, 20, 62].