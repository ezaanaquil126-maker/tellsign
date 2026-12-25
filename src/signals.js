import { lowHbScore } from "./hemoglobin.js";
import { MODEL } from "./model.js";

// Turns patch measurements into visual signals.
//
// Low haemoglobin comes from a model trained on real patients (see training/).
// Every other colour signal compares two spots on the SAME photo of the SAME person.
// Absolute skin colour depends on skin tone and lighting, so it is never used.
// Those other limits are hand-set heuristics, not clinically validated cut-offs.

// "at" is where markers start when the AI cannot find a face or hand.
export const VIEWS = {
  face: {
    label: "Face",
    tip: "Face a window. No makeup, lipstick or filters.",
    points: [
      { id: "cheek", label: "Cheek", size: 1, at: [[0.33, 0.55], [0.67, 0.55]], skin: true },
      { id: "undereye", label: "Under eye", size: 0.75, at: [[0.39, 0.478], [0.61, 0.478]] },
      { id: "lip", label: "Lower lip", size: 0.6, at: [[0.5, 0.683]] },
    ],
  },
  hand: {
    label: "Hand",
    tip: "Lay your hand flat on white paper, fingers spread. No nail polish.",
    points: [
      { id: "nail", label: "Nail bed", size: 0.7, at: [[0.3, 0.28], [0.419, 0.24], [0.567, 0.222]] },
      { id: "finger", label: "Finger", size: 0.7, at: [[0.34, 0.38], [0.43, 0.34], [0.555, 0.33]], skin: true },
      { id: "knuckle", label: "Knuckle", size: 0.8, at: [[0.55, 0.426], [0.42, 0.44]] },
      { id: "back", label: "Back of hand", size: 1, at: [[0.5, 0.67]], skin: true },
      { id: "paper", label: "White paper", size: 1, at: [[0.42, 0.1], [0.58, 0.1]], white: true },
    ],
  },
};

export const SIGNALS = [
  { id: "photo_pale_lips", label: "Pale lips", view: "face", needs: ["lip", "cheek"], unit: "Redness compared with cheek",
    value: (p) => p.lip.a - p.cheek.a, limit: 4, flagWhen: "below", range: [-5, 25] },
  { id: "photo_dark_undereye", label: "Dark under eyes", view: "face", needs: ["cheek", "undereye"], unit: "Darkness compared with cheek",
    value: (p) => p.cheek.L - p.undereye.L, limit: 9, flagWhen: "above", range: [-5, 25] },
  { id: "photo_rough_face", label: "Rough cheek texture", view: "face", needs: ["cheek"], unit: "Unevenness",
    value: (p) => p.cheek.roughness, limit: 2.4, flagWhen: "above", range: [0, 5] },
  { id: "photo_low_hb", label: "Low-haemoglobin nail colour", view: "hand", needs: ["nail", "finger", "paper"], unit: "Match with low-haemoglobin patients", trained: true,
    value: (p) => lowHbScore({ nail: p.nail.rgb, finger: p.finger.rgb, paper: p.paper.rgb }), limit: MODEL.limit, flagWhen: "above", range: [0, 1] },
  { id: "photo_dark_knuckles", label: "Darker knuckles", view: "hand", needs: ["back", "knuckle"], unit: "Darkness compared with hand",
    value: (p) => p.back.L - p.knuckle.L, limit: 12, flagWhen: "above", range: [-5, 30] },
  { id: "photo_rough_hand", label: "Rough hand texture", view: "hand", needs: ["back"], unit: "Unevenness",
    value: (p) => p.back.roughness, limit: 2.4, flagWhen: "above", range: [0, 5] },
];

/** @param patches map of point id to a usable patch. Unusable patches must be left out. */
export function readSignals(patches) {
  return SIGNALS.filter((s) => s.needs.every((id) => patches[id])).flatMap((s) => {
    const value = s.value(patches);
    return value === null ? [] : { ...s, value, flagged: s.flagWhen === "below" ? value < s.limit : value > s.limit };
  });
}
