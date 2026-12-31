/**
 * How much protein people are advised to eat, and who says so. Pages, answers and articles take
 * the numbers from here, so that they agree with each other.
 */

export interface Source {
  name: string;
  url: string;
}

export const NUTRITION_SOURCES = {
  guidelines: {
    name: "Dietary Guidelines for Americans, 2025 to 2030, page 2 (USDA and HHS)",
    url: "https://www.realfood.gov/documents/DGA.pdf",
  },
  foundation: {
    name: "The Scientific Foundation for the Dietary Guidelines, pages 37 and 38 (USDA and HHS, 2026)",
    url: "https://www.realfood.gov/documents/Scientific%20Report_508.pdf",
  },
  training: {
    name: "International Society of Sports Nutrition: position stand on protein and exercise, 2017",
    url: "https://doi.org/10.1186/s12970-017-0177-8",
  },
  plateau: {
    name: "Morton and others: 49 trials of extra protein with strength training, British Journal of Sports Medicine, 2018",
    url: "https://doi.org/10.1136/bjsports-2017-097608",
  },
  weightLoss: {
    name: "Leidy and others: the role of protein in weight loss and maintenance, American Journal of Clinical Nutrition, 2015",
    url: "https://doi.org/10.3945/ajcn.114.084038",
  },
  older: {
    name: "PROT-AGE study group: protein for older people, Journal of the American Medical Directors Association, 2013",
    url: "https://doi.org/10.1016/j.jamda.2013.05.021",
  },
  kidneysHealthy: {
    name: "Devries and others: kidney function on higher-protein diets, 28 trials, Journal of Nutrition, 2018",
    url: "https://doi.org/10.1093/jn/nxy197",
  },
  kidneyDisease: {
    name: "KDIGO 2024 guideline for chronic kidney disease, recommendation 3.3.1.1",
    url: "https://kdigo.org/wp-content/uploads/2024/03/KDIGO-2024-CKD-Guideline.pdf",
  },
  kidneyDiet: {
    name: "National Institute of Diabetes and Digestive and Kidney Diseases: eating with chronic kidney disease",
    url: "https://www.niddk.nih.gov/health-information/kidney-disease/chronic-kidney-disease-ckd/eating-nutrition",
  },
  intake: {
    name: "Berryman and others: protein intake in the United States, American Journal of Clinical Nutrition, 2018",
    url: "https://doi.org/10.1093/ajcn/nqy088",
  },
  perMeal: {
    name: "Schoenfeld and Aragon: how much protein can the body use in a single meal, 2018",
    url: "https://doi.org/10.1186/s12970-018-0215-1",
  },
  bigMeal: {
    name: "Trommelen and others: 100 g of protein in one meal, Cell Reports Medicine, 2023",
    url: "https://doi.org/10.1016/j.xcrm.2023.101324",
  },
  timing: {
    name: "Schoenfeld, Aragon and Krieger: protein timing, a meta-analysis, 2013",
    url: "https://doi.org/10.1186/1550-2783-10-53",
  },
  adjustedWeight: {
    name: "European advice on eating with obesity medicines, 2026 (EASO, EFAD, ECPO)",
    url: "https://easo.org/wp-content/uploads/2026/07/obesity-incretin-based-therapy_v6.pdf",
  },
  collagen: {
    name: "Phillips: protein quality scores, corrected table, Frontiers in Nutrition, 2023",
    url: "https://doi.org/10.3389/fnut.2022.1078528",
  },
  label: {
    name: "FDA rule on nutrition labels, 21 CFR 101.9",
    url: "https://www.ecfr.gov/current/title-21/section-101.9",
  },
} satisfies Record<string, Source>;

export const LB_PER_KG = 2.2046;

export interface Goal {
  id: string;
  label: string;
  /** who this is for */
  text: string;
  /** grams of protein for each kilogram of body weight a day */
  low: number;
  high: number;
  /** who says so, in a sentence: "That is the goal for ..." */
  from: string;
  source: Source;
}

export const GOALS: Goal[] = [
  {
    id: "health",
    label: "Healthy adult",
    text: "the goal in the current US Dietary Guidelines",
    low: 1.2,
    high: 1.6,
    from: "the goal for adults in the Dietary Guidelines for Americans, 2025 to 2030",
    source: NUTRITION_SOURCES.guidelines,
  },
  {
    id: "train",
    label: "I train",
    text: "strength or endurance, several times a week",
    low: 1.4,
    high: 2,
    from: "the advice of the International Society of Sports Nutrition for people who train",
    source: NUTRITION_SOURCES.training,
  },
  {
    id: "lose",
    label: "I want to lose weight",
    text: "and keep the muscle",
    low: 1.2,
    high: 1.6,
    from: "the range that helped in weight-loss trials",
    source: NUTRITION_SOURCES.weightLoss,
  },
  {
    id: "older",
    label: "I am over 65",
    text: "healthy, with or without exercise",
    low: 1,
    high: 1.2,
    from: "the advice of the PROT-AGE study group for healthy people over 65, who should aim for the upper end if they exercise",
    source: NUTRITION_SOURCES.older,
  },
  {
    id: "minimum",
    label: "Just the minimum",
    text: "the recommended dietary allowance",
    low: 0.8,
    high: 0.8,
    from: "the recommended dietary allowance (RDA), which is a floor against deficiency and not a target",
    source: NUTRITION_SOURCES.foundation,
  },
];

/** Grams a day for a body weight in pounds, as a rounded range. */
export const gramsFor = (pounds: number, goal: Pick<Goal, "low" | "high">) => ({
  low: Math.round((pounds / LB_PER_KG) * goal.low),
  high: Math.round((pounds / LB_PER_KG) * goal.high),
});
