import { NUTRIENTS, QUESTIONS, URGENT_ADVICE, OTHER_CAUSES } from "./knowledge.js";
import { SIGNALS } from "./signals.js";

const META = new Map(SIGNALS.map((s) => [s.id, { label: s.label, source: "photo" }]));
for (const g of QUESTIONS) for (const [id, label] of g.items) META.set(id, { label, source: g.id });

export const PHOTO_CAP = 1.5; // photos can nudge a result, never carry it
export const BANDS = { strong: "Worth testing", some: "Some signs", weak: "Few signs" };

/** Every point in a score is returned with its source, so the UI can explain it. */
export function assess(answerIds, flaggedSignalIds = []) {
  const answers = new Set(answerIds);
  const active = new Set([...answers, ...flaggedSignalIds]);

  const results = NUTRIENTS.map((nutrient) => {
    const reasons = Object.entries(nutrient.evidence)
      .filter(([id]) => active.has(id))
      .map(([id, weight]) => ({ id, weight, ...META.get(id), otherCause: OTHER_CAUSES[id] }));
    const total = (test) => reasons.filter(test).reduce((s, r) => s + r.weight, 0);
    const rawPhoto = total((r) => r.source === "photo");
    if (rawPhoto > PHOTO_CAP) {
      for (const r of reasons) if (r.source === "photo") r.weight *= PHOTO_CAP / rawPhoto;
    }
    const score = total(() => true);
    const kinds = new Set(reasons.map((r) => r.source)).size;
    // "Worth testing" needs agreement between different kinds of evidence.
    const band = score >= 5 && kinds >= 2 ? "strong" : score >= 2.5 ? "some" : "weak";
    reasons.sort((x, y) => y.weight - x.weight);
    return { nutrient, score, band, reasons };
  }).filter((r) => r.score > 0).sort((x, y) => y.score - x.score);

  return { urgent: Object.keys(URGENT_ADVICE).filter((id) => answers.has(id)).map((id) => URGENT_ADVICE[id]), results };
}
