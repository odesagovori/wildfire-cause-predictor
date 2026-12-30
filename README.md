# Wildfire Cause Predictor

What likely started a wildfire? Mark the smoke on a map, choose a date and hour, and get the estimated causes with an explanation of what drove them.

**Live demo:** https://wildfire-cause-predictor.onrender.com (the first load may take about a minute)

![The lookout desk](screenshot.png)

## Features

- Probabilities for seven wildfire causes
- Per-prediction explanations with Kernel SHAP, written in Node.js
- A lookout-station interface whose scenery follows the selected hour

## Data

[1.88 Million US Wildfires](https://www.kaggle.com/datasets/rtatman/188-million-us-wildfires) (1992–2015, CC0).

I removed fires recorded as Miscellaneous or Missing/Undefined, leaving 1,389,937 fires in seven groups: Debris Burning, Arson, Lightning, Equipment Use, Campfire, Children and Other human.

![Causes by month](causes_by_month.png)

## Method

- **Split by time:** trained on 1992–2011, validated on 2012–2013, tested on 2014–2015.
- **Features:** location, state, day of year, hour, day of week and the causes of earlier fires nearby.
- **Model:** LightGBM, exported to ONNX and served with Node.js.
- **Baseline:** the most common cause for each state and month.

## Results on 2014–2015 (99,175 fires)

| Model | Accuracy | Macro F1 |
|---|---|---|
| Baseline | 48.5% | 0.271 |
| LightGBM | 54.8% | 0.383 |
| LightGBM with probability correction | 56.8% | 0.384 |

The correction was fitted on 2012–2013, but I decided to try it after seeing the test results.

### Strengths and weaknesses

On the 2012–2013 validation fires, before the correction, the model found 81% of lightning fires and 74% of debris burning fires, but only 11% of fires started by children and 15% of the "Other human" group.

### Calibration

Before the correction, the model was overconfident about arson and underconfident about debris burning. The correction reduced the average gap for arson from 6.8 to 3.1 points, and for debris burning from 6.8 to 1.9.

![Calibration before the correction](calibration.png)

### What didn't help

In a 4,000-fire experiment, weather from the previous seven days showed no clear improvement, so I didn't add it. Adding the day of the week also made little difference.

## Explanations

Features are grouped into location, day of year, hour, day of week and nearby fire history, and compared against 64 real training fires. On a test case, the Node.js values matched exact Shapley values computed in Python to four decimal places.

## Limitations

- The model chooses only among identified causes.
- It learned from US fires up to 2011, so current patterns may differ.
- It gives an estimate, not proof of what started a fire.
- Explanations describe the model's reasoning, not physical cause and effect.

## Tech stack

Python (pandas, scikit-learn, LightGBM), ONNX Runtime, Node.js, Express, React, Vite, Leaflet and Tailwind CSS.

## Run it locally

The trained model is included, so only Node.js is needed to run the app:

```bash
npm --prefix client install
npm --prefix client run build
npm --prefix server install
node server/server.js
```

Then open http://localhost:3001.

To retrain, put the Kaggle `.sqlite` file in a `data` folder and run:

```bash
pip install pandas matplotlib scikit-learn lightgbm onnx onnxmltools onnxruntime
python train.py
```

## Credits

Map data © OpenStreetMap contributors. Weather data for the experiment from [Open-Meteo](https://open-meteo.com) (CC BY 4.0). The visual mood was inspired by the game Firewatch.