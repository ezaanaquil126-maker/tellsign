// The knowledge base. Edit this file to change what the app asks and how it weighs answers.

export const QUESTIONS = [
  { id: "urgent", title: "Any of these right now?", items: [
    ["yellow_eyes", "Yellow skin or eyes"], ["breathless", "Breathless at rest"], ["chest_pain", "Chest pain"],
    ["fainting", "Fainting"], ["weakness", "New weakness or trouble walking"], ["mole", "A mole that is changing"],
    ["fast_swelling", "Swelling of the face or tongue"],
  ]},
  { id: "sign", title: "On your skin, nails, mouth or hair", items: [
    ["pale", "Paler than usual"], ["spoon_nails", "Spoon-shaped nails"], ["brittle_nails", "Brittle or splitting nails"],
    ["mouth_cracks", "Cracks at mouth corners"], ["sore_tongue", "Smooth or sore tongue"], ["bleeding_gums", "Bleeding gums"],
    ["bruising", "Bruising easily"], ["slow_healing", "Wounds heal slowly"], ["rough_bumps", "Rough bumps on arms or thighs"],
    ["dry_skin", "Very dry skin"], ["scaly_rash", "Scaly rash around mouth or hands"], ["hair_loss", "Hair thinning"],
    ["dark_knuckles", "Knuckles darker than before"], ["neck_swelling", "Swelling at front of neck"],
  ]},
  { id: "symptom", title: "How you've felt lately", items: [
    ["tired", "Tired most days"], ["tingling", "Tingling hands or feet"], ["cramps", "Muscle cramps or twitches"],
    ["bone_pain", "Aching bones or weak muscles"], ["cold", "Often cold"], ["ice", "Craving ice or dirt"],
    ["night_vision", "Hard to see in dim light"], ["taste_loss", "Weaker taste or smell"], ["foggy", "Poor memory or focus"],
  ]},
  { id: "risk", title: "About your diet and health", items: [
    ["vegan", "Vegan or vegetarian"], ["few_veg", "Few fruits or vegetables"], ["no_dairy", "No dairy or fortified milk"],
    ["no_iodine", "No iodised salt, fish or dairy"], ["low_sun", "Little time in the sun"], ["heavy_periods", "Heavy periods"],
    ["pregnant", "Pregnant or recently pregnant"], ["gut", "Coeliac, Crohn's or gut surgery"],
    ["acid_meds", "Long-term acid reflux medicine"], ["metformin", "Taking metformin"], ["alcohol", "Drinking heavily"],
  ]},
];

export const URGENT_ADVICE = {
  yellow_eyes: "Yellow skin or eyes can be a liver or blood problem. Get seen today.",
  breathless: "Breathlessness at rest needs emergency care.",
  chest_pain: "Chest pain needs emergency care.",
  fainting: "Fainting should be checked by a doctor today.",
  weakness: "New weakness or trouble walking needs urgent care.",
  mole: "Have a changing mole looked at by a doctor soon.",
  fast_swelling: "Swelling of the face or tongue needs emergency care.",
};

// Everyday explanations that are often more likely than a deficiency.
export const OTHER_CAUSES = {
  photo_pale_lips: "lighting or lip products", photo_low_hb: "cold hands, lighting or anaemia from other causes",
  photo_dark_undereye: "genetics, shadows or poor sleep", photo_dark_knuckles: "natural skin tone or friction",
  photo_rough_face: "dry weather or camera noise", photo_rough_hand: "hand washing or camera noise",
  brittle_nails: "frequent hand washing", dry_skin: "cold weather or eczema", hair_loss: "stress, hormones or genetics",
  tired: "poor sleep, stress or illness", mouth_cracks: "lip licking or a yeast infection", bruising: "medicines such as aspirin",
  bleeding_gums: "gum disease", cramps: "exercise or dehydration", rough_bumps: "keratosis pilaris, which is harmless",
  scaly_rash: "eczema or psoriasis", tingling: "a pinched nerve or diabetes", cold: "an underactive thyroid",
  taste_loss: "a cold or recent infection", foggy: "poor sleep or stress", slow_healing: "diabetes",
};

export const NUTRIENTS = [
  { id: "iron", name: "Iron", kind: "Mineral", test: "Ferritin and full blood count", foods: "Red meat, lentils, beans, spinach, fortified cereal",
    evidence: { pale: 2, spoon_nails: 3, brittle_nails: 1, mouth_cracks: 1, sore_tongue: 1, hair_loss: 1, tired: 1, cold: 1, ice: 3, foggy: 0.5, heavy_periods: 2, pregnant: 1.5, vegan: 1, gut: 1.5, acid_meds: 0.5, photo_pale_lips: 1, photo_low_hb: 1.5, photo_dark_undereye: 0.25 } },
  { id: "zinc", name: "Zinc", kind: "Mineral", test: "Plasma zinc", foods: "Meat, shellfish, pumpkin seeds, chickpeas",
    evidence: { scaly_rash: 2, slow_healing: 2, taste_loss: 2, hair_loss: 1.5, brittle_nails: 0.5, dry_skin: 0.5, vegan: 1, gut: 1.5, alcohol: 1, photo_rough_face: 0.25, photo_rough_hand: 0.25 } },
  { id: "iodine", name: "Iodine", kind: "Mineral", test: "Thyroid function (TSH)", foods: "Iodised salt, fish, dairy, eggs",
    evidence: { neck_swelling: 3, cold: 1.5, dry_skin: 1, tired: 0.5, hair_loss: 0.5, foggy: 0.5, no_iodine: 2.5, vegan: 0.5, pregnant: 1 } },
  { id: "magnesium", name: "Magnesium", kind: "Mineral", test: "Serum magnesium", foods: "Nuts, seeds, whole grains, leafy greens",
    evidence: { cramps: 2, tingling: 1, tired: 0.5, alcohol: 2, acid_meds: 1.5, gut: 1.5, few_veg: 0.5 } },
  { id: "calcium", name: "Calcium", kind: "Mineral", test: "Serum calcium and vitamin D", foods: "Dairy, fortified plant milk, tofu, tinned sardines",
    evidence: { cramps: 1.5, tingling: 1.5, brittle_nails: 0.5, dry_skin: 0.5, no_dairy: 2, low_sun: 0.5, gut: 1 } },
  { id: "b12", name: "Vitamin B12", kind: "Vitamin", test: "Serum B12, with MMA if borderline", foods: "Meat, fish, eggs, dairy, fortified foods",
    evidence: { sore_tongue: 2, tingling: 2.5, pale: 1, dark_knuckles: 1.5, mouth_cracks: 0.5, tired: 1, foggy: 1.5, vegan: 2, gut: 1.5, acid_meds: 1.5, metformin: 2, photo_pale_lips: 0.5, photo_low_hb: 0.5, photo_dark_knuckles: 0.5 } },
  { id: "folate", name: "Folate", kind: "Vitamin", test: "Serum folate and full blood count", foods: "Leafy greens, beans, citrus, fortified grains",
    evidence: { sore_tongue: 1.5, pale: 1, mouth_cracks: 0.5, tired: 1, few_veg: 2, alcohol: 1.5, pregnant: 1.5, gut: 1, photo_pale_lips: 0.5, photo_low_hb: 0.5 } },
  { id: "riboflavin", name: "Vitamin B2", kind: "Vitamin", test: "Usually judged from diet and signs", foods: "Milk, eggs, almonds, mushrooms",
    evidence: { mouth_cracks: 2, sore_tongue: 1.5, scaly_rash: 1, no_dairy: 1.5, vegan: 0.5, alcohol: 1 } },
  { id: "c", name: "Vitamin C", kind: "Vitamin", test: "Plasma vitamin C", foods: "Citrus, peppers, strawberries, broccoli",
    evidence: { bleeding_gums: 2.5, bruising: 2, slow_healing: 1.5, rough_bumps: 1, tired: 0.5, few_veg: 2.5, alcohol: 0.5 } },
  { id: "d", name: "Vitamin D", kind: "Vitamin", test: "25-hydroxyvitamin D", foods: "Oily fish, eggs, fortified milk, plus safe sun",
    evidence: { bone_pain: 2.5, cramps: 0.5, tired: 0.5, low_sun: 2.5, no_dairy: 0.5, gut: 1, vegan: 0.5 } },
  { id: "a", name: "Vitamin A", kind: "Vitamin", test: "Serum retinol", foods: "Carrots, sweet potato, eggs, liver (not in pregnancy)",
    evidence: { night_vision: 3, rough_bumps: 1.5, dry_skin: 1, few_veg: 1, gut: 1.5, photo_rough_face: 0.25 } },
];
