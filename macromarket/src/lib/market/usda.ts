/**
 * What is in plain food, from USDA FoodData Central (Standard Reference): protein and calories in
 * 100 g of what you eat, and how much of the weight as bought is bone or shell.
 *
 * Only bone and shell are taken off. Fat, skin and gristle stay in, because people differ in what
 * they eat of those.
 */
export interface UsdaFacts {
  /** the entry: fdc.nal.usda.gov/food-details/<id>/nutrients */
  id: number;
  name: string;
  protein: number;
  kcal: number;
  /** bone or shell, percent of the weight as bought */
  refuse: number;
}

const facts = (id: number, name: string, protein: number, kcal: number, refuse = 0): UsdaFacts => ({
  id, name, protein, kcal, refuse,
});

export const USDA = {
  chickenLeg: facts(172378, "Chicken, broilers or fryers, leg, meat and skin, raw", 16.4, 214, 27),
  chickenDrumstick: facts(172373, "Chicken, broilers or fryers, drumstick, meat and skin, raw", 18.1, 161, 33),
  chickenThigh: facts(172385, "Chicken, broilers or fryers, thigh, meat and skin, raw", 16.5, 221, 15),
  chickenThighMeat: facts(173627, "Chicken, broilers or fryers, thigh, meat only, raw", 19.7, 121),
  chickenBreast: facts(171077, "Chicken, broilers or fryers, breast, skinless, boneless, raw", 22.5, 120),
  chickenWhole: facts(171447, "Chicken, broilers or fryers, meat and skin, raw", 18.6, 215, 32),
  groundTurkey93: facts(172850, "Turkey, ground, 93% lean, 7% fat, raw", 18.7, 150),
  turkeyWhole: facts(171081, "Turkey, whole, meat and skin, raw", 21.6, 143, 29),
  hamShank: facts(168347, "Pork, cured, ham, water added, shank, bone-in, unheated", 16.6, 167, 10),
  porkShoulder: facts(167849, "Pork, fresh, shoulder (Boston butt), blade, raw", 17.4, 186, 9),
  porkLoin: facts(168314, "Pork, fresh, loin, top loin roast, boneless, raw", 21.3, 166),
  porkTenderloin: facts(168312, "Pork, fresh, loin, tenderloin, raw", 20.6, 120),
  porkChop: facts(168286, "Pork, fresh, loin, center loin chops, boneless, raw", 21.1, 201),
  hamBoneless: facts(168295, "Pork, cured, ham, boneless, extra lean and regular, unheated", 18.3, 162),
  bacon: facts(168277, "Pork, cured, bacon, unprepared", 13.7, 393),
  groundBeef80: facts(174036, "Beef, ground, 80% lean, 20% fat, raw", 17.2, 254),
  groundBeef90: facts(174030, "Beef, ground, 90% lean, 10% fat, raw", 20, 176),
  beefRound: facts(169523, "Beef, round, eye of round roast, raw", 21.5, 166),
  beefChuck: facts(170813, "Beef, chuck, under blade pot roast, boneless, raw", 19.2, 196),
  beefSirloin: facts(168726, "Beef, top sirloin steak, raw", 20.3, 201),
  egg: facts(171287, "Egg, whole, raw, fresh", 12.6, 143, 12),
  milkWhole: facts(171265, "Milk, whole, 3.25% milkfat", 3.15, 61),
  milkLowFat: facts(171267, "Milk, reduced fat, 2% milkfat", 3.3, 50),
  milkSkim: facts(171269, "Milk, nonfat (skim)", 3.37, 34),
  greekYogurt: facts(170903, "Yogurt, Greek, plain, low fat", 9.95, 73),
  cottageCheese: facts(172179, "Cheese, cottage, creamed", 11.1, 98),
  cheddar: facts(173414, "Cheese, cheddar", 22.9, 403),
  beans: facts(175199, "Beans, pinto, dry", 21.4, 347),
  pasta: facts(169736, "Pasta, dry, enriched", 13, 371),
  bread: facts(174924, "Bread, white, commercially prepared", 8.85, 266),
  rice: facts(168877, "Rice, white, long-grain, dry, enriched", 7.13, 365),
  flour: facts(168894, "Wheat flour, white, all-purpose, enriched", 10.3, 364),
};

export type UsdaKey = keyof typeof USDA;

export const usdaUrl = (id: number) => `https://fdc.nal.usda.gov/food-details/${id}/nutrients`;
