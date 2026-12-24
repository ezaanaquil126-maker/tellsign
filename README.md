# Tellsign

Scan your face and hands for visible signs of vitamin and mineral deficiency. AI finds the right spots by itself, then you answer a few questions and see which nutrients are worth asking a doctor about, and why.

**[Open the app](https://ezaanaquil126-maker.github.io/tellsign/)**: free, in any browser, on your phone or computer.

Everything runs in your browser. No account, no server, and photos never leave your device.

![Skin readings from a sample face](docs/photos.jpg)

> **Not a medical device.** Tellsign cannot diagnose a deficiency. Only a blood test and a clinician can.

## What it does

- **Scans by itself.** Look at the camera and hold still. It coaches you into position, takes the photo and places every measuring spot.
- **Measures skin and nails.** Checks lips, under-eyes, cheeks, nail beds, knuckles and hands for paleness, darkening and rough texture.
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

Open http://localhost:4173 and choose **Try it with a sample**. There is nothing to install or build. The first scan downloads the AI, about 8 MB for faces and another 8 MB for hands.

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
| Compare | `src/signals.js` | Compares spots on the same person, such as lip against cheek |
| Weigh | `src/engine.js` | Adds up evidence from photos, signs, symptoms and diet |
| Explain | `src/app.js` | Shows each piece of evidence behind a result |

### Decisions worth knowing

- **Your skin is the baseline.** Fixed colour cut-offs fail across skin tones, so Tellsign only compares a person with themselves. The tests cover light and deep skin.
- **The AI finds, the rules decide.** The AI only locates your face and hands. It is not trained to detect deficiencies. The app then measures colour and applies readable rules, so every result can be explained.
- **Photos can't decide a result.** Lighting is unreliable, so photo evidence is capped. "Worth testing" needs at least two different kinds of evidence.
- **Privacy is enforced.** The page's Content Security Policy only allows connections to its own address, a static site with nothing that receives data. That also blocks the usage logging built into MediaPipe.
- **Rules instead of a black box.** Every weight sits in `src/knowledge.js`, where a clinician could read and correct it.

## Limits

The cut-offs and weights are hand-set from general medical knowledge. They have not been tested on patients or reviewed by a clinician. Lighting, makeup, nail polish and camera processing all affect readings, and most of these signs have causes unrelated to nutrition.

## Work with me

Built by [ezaanaquil126-maker](https://github.com/ezaanaquil126-maker). Want an app like this for your business? [Open an issue](https://github.com/ezaanaquil126-maker/tellsign/issues) and tell me what you need.

## License

MIT. The files in `vendor/mediapipe` are Google's [MediaPipe](https://github.com/google-ai-edge/mediapipe), under the Apache 2.0 licence included there.
