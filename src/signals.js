// Turns patch measurements into visual signals.
//
// Every colour signal compares two spots on the SAME photo of the SAME person.
// Absolute skin colour depends on skin tone and lighting, so it is never used.
// Limits are hand-set heuristics, not clinically validated cut-offs.

export const VIEWS = {
  face: {
    label: "Face",
    tip: "Face a window. No makeup, lipstick or filters.",
    points: [
      { id: "cheek", label: "Cheek", at: [0.347, 0.6], skin: true },
      { id: "undereye", label: "Under eye", at: [0.4, 0.506] },
      { id: "lip", label: "Lower lip", at: [0.5, 0.688] },
    ],
  },
  hand: {
    label: "Hand",
    tip: "Back of your hand, fingers flat and relaxed. No nail polish.",
    points: [
      { id: "nail", label: "Nail bed", at: [0.456, 0.217] },
      { id: "knuckle", label: "Knuckle", at: [0.456, 0.531] },
      { id: "back", label: "Back of hand", at: [0.5, 0.7], skin: true },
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
  { id: "photo_pale_nails", label: "Pale nail beds", view: "hand", needs: ["nail", "back"], unit: "Redness compared with hand",
    value: (p) => p.nail.a - p.back.a, limit: 1, flagWhen: "below", range: [-8, 16] },
  { id: "photo_dark_knuckles", label: "Darker knuckles", view: "hand", needs: ["back", "knuckle"], unit: "Darkness compared with hand",
    value: (p) => p.back.L - p.knuckle.L, limit: 12, flagWhen: "above", range: [-5, 30] },
  { id: "photo_rough_hand", label: "Rough hand texture", view: "hand", needs: ["back"], unit: "Unevenness",
    value: (p) => p.back.roughness, limit: 2.4, flagWhen: "above", range: [0, 5] },
];

/** @param patches map of point id to a usable patch. Unusable patches must be left out. */
export function readSignals(patches) {
  return SIGNALS.filter((s) => s.needs.every((id) => patches[id])).map((s) => {
    const value = s.value(patches);
    return { ...s, value, flagged: s.flagWhen === "below" ? value < s.limit : value > s.limit };
  });
}
