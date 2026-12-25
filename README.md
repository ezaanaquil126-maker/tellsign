# Tellsign

Scan your face and hands for visible signs of vitamin and mineral deficiency. AI finds the right spots by itself, then you answer a few questions and see which nutrients are worth asking a doctor about, and why.

**[Open the app](https://ezaanaquil126-maker.github.io/tellsign/)**: free, in any browser, on your phone or computer.

Everything runs in your browser. No account, no server, and photos never leave your device.

![Skin readings from a sample face](docs/photos.jpg)

> **Not a medical device.** Tellsign cannot diagnose a deficiency. Only a blood test and a clinician can.

## What it does

- **Scans by itself.** Look at the camera and hold still. It coaches you into position, takes the photo and places every measuring spot.
- **Checks for low haemoglobin with a trained model.** Lay your hand on white paper and it compares your nail and finger colour with 250 patients who had blood tests.
- **Measures the rest by simple rules.** Lips, under-eyes, cheeks, knuckles and hands are checked for paleness, darkening and rough texture.
- **Covers 11 nutrients.** Iron, zinc, iodine, magnesium, calcium, folate, and vitamins A, B2, B12, C and D.
- **Explains every result.** Each one lists its evidence, other everyday causes, the blood test to ask about, and foods that contain it.
- **Puts safety first.** Symptoms such as chest pain or yellow eyes show urgent advice above everything else.
- **Rejects bad photos.** Too dark, too bright, on an edge, or not skin: it says so and leaves that spot out.

![Results with the evidence behind each nutrient](docs/results.jpg)

## Install it as an app

Tellsign installs from its web address and opens offline, with its own icon and window.

- **iPhone or iPad:** tap Share, then **Add to Home Screen**.
- **Android, or Chrome on a computer:** select **Install the app** at the bottom of the page.
- **Safari on a Mac:** choose **File**, then **Add to Dock**.

Installing needs an `https` address, such as GitHub Pages, or `localhost`.

## Run it

```bash
python3 -m http.server 4173
```

Open http://localhost:4173 and choose **Try it on a sample face**. There is nothing to install or build. The first scan downloads the AI, about 8 MB for faces and another 8 MB for hands.

Run the tests (Node 20 or later):

```bash
npm test
```

## How it works

| Step | File | What happens |
| --- | --- | --- |
| Find | `src/scanner.js` | Runs MediaPipe on the device: 478 face points or 21 hand joints |
| Place | `src/landmarks.js` | Turns those points into spots to measure, and gives framing advice |
| Measure | `src/color.js` | Converts each spot to CIE L\*a\*b\* and takes medians, so stray hairs and glare don't skew it |
| Predict | `src/hemoglobin.js` | Runs the trained low-haemoglobin model on nail, finger and paper colour |
| Compare | `src/signals.js` | Compares other spots on the same person, such as lip against cheek |
| Weigh | `src/engine.js` | Adds up evidence from photos, signs, symptoms and diet |
| Explain | `src/app.js` | Shows each piece of evidence behind a result |

## The trained model

The hand scan uses a small logistic regression trained on [250 hospital patients](https://doi.org/10.6084/m9.figshare.25867432) (Yakimov et al., *Scientific Data*, 2024, public domain). Each photo comes with a haemoglobin blood result. "Low" means under 120 g/L, which 69 of them were.

![Hand scan on the sample drawing](docs/hand.jpg)

Scores on patients the model had not seen:

| Measure | Result |
| --- | --- |
| Ranks a low patient above a normal one (AUC) | 0.80 (95% range 0.73 to 0.86) |
| Same, on measurement days it had not seen | 0.79 |
| Low patients caught | 59% |
| Other patients correctly cleared | 80% |

So it misses about 4 in 10 low results and wrongly flags 2 in 10 others. It is a clue, not a test.

- **It replaced a rule that didn't work.** The first version flagged nails that were not much redder than nearby skin. On these patients that did worse than guessing, so it was removed.
- **White paper matters.** Dividing by the paper's colour cancels the colour and brightness of the light. Without paper there is no reading.
- **It can refuse.** Colours far outside the training data get no score.

**What is not proven.** All training photos came from one camera setup. The model has not been tested on phone photos, and the automatic nail finder could not be checked on this data because the photos crop out the palm. The dataset does not record skin tone or sex in its files, so it may work less well for some people. Low haemoglobin also has causes other than low iron.

Retrain it with numpy: `python3 training/train.py`. The colours it learns from are in `training/measurements.csv`, and `training/measure.py` rebuilds that file from the original photos.

### Decisions worth knowing

- **Your skin is the baseline.** Fixed colour cut-offs fail across skin tones, so the simple rules only compare a person with themselves. The tests cover light and deep skin.
- **One trained check, the rest readable rules.** MediaPipe finds your face and hands. Only the low-haemoglobin check is trained on patients. No openly licensed photos with blood results were found for the other signs, so those stay as plain rules.
- **Photos can't decide a result.** Lighting is unreliable, so photo evidence is capped. "Worth testing" needs at least two different kinds of evidence.
- **Privacy is enforced.** The page's Content Security Policy only allows connections to its own address, a static site with nothing that receives data. That also blocks the usage logging built into MediaPipe.
- **Rules instead of a black box.** Every weight sits in `src/knowledge.js`, where a clinician could read and correct it.

## Limits

Apart from the low-haemoglobin model, the cut-offs and weights are hand-set from general medical knowledge. They have not been tested on patients. No clinician has reviewed any of it. Lighting, makeup, nail polish and camera processing all affect readings, and most of these signs have causes unrelated to nutrition.

## Work with me

Built by [ezaanaquil126-maker](https://github.com/ezaanaquil126-maker). Want an app like this for your business? See [my other apps and get in touch](https://ezaanaquil126-maker.github.io/).

## License

MIT. The files in `vendor/mediapipe` are Google's [MediaPipe](https://github.com/google-ai-edge/mediapipe), under the Apache 2.0 licence included there.
