import type { CategorySlug } from "./types";

export interface Category {
  slug: CategorySlug;
  /** as a page title */
  name: string;
  /** on a sign or a button */
  short: string;
  /** one of them, in a sentence: "a protein bar" */
  one: string;
  /** after "a typical", where the price of its protein is meant and not that of the pack */
  typical: string;
  /** opens the page: what this kind of protein is like to buy */
  intro: string;
  /** what to look at before buying, each point standing for itself */
  tips: string[];
  /** a typical pack for the price checker */
  pack: { word: string; servings: number; protein: number };
}

export const CATEGORIES: Category[] = [
  {
    slug: "whey-protein",
    name: "Whey and casein powder",
    short: "Whey powder",
    one: "a tub of whey",
    typical: "whey powder",
    intro:
      "Whey is what is left of milk when cheese is made, dried and filtered until little but protein remains. Casein is the other milk protein: it digests more slowly and makes a thicker shake.",
    tips: [
      "Compare the protein in the whole tub, not its weight. Two 5 lb tubs can differ by 400 grams of protein.",
      "Isolate is filtered further than concentrate, so it has less lactose and costs more. The protein itself does the same job.",
      "Big tubs are not always the better buy: check the price of 10 grams for both sizes.",
    ],
    pack: { word: "servings in the tub", servings: 70, protein: 25 },
  },
  {
    slug: "plant-protein",
    name: "Plant protein powder",
    short: "Plant powder",
    one: "a bag of plant protein",
    typical: "plant powder",
    intro:
      "Pea, soy, rice, hemp and pumpkin seed, alone or blended. Plain pea protein is often the cheapest powder of all; blends with flavor, sweetener and added vitamins cost two to four times as much.",
    tips: [
      "Pea protein is low in methionine and rice protein is low in lysine. A blend of both, or a normal mixed diet, evens that out.",
      "Serving sizes differ a lot, from 10 to 57 grams of powder. The price of 10 grams of protein is the only fair comparison.",
      "Unflavored pea protein tastes earthy. It disappears in oatmeal, soups and smoothies with fruit.",
    ],
    pack: { word: "servings in the bag", servings: 30, protein: 21 },
  },
  {
    slug: "protein-bars",
    name: "Protein bars",
    short: "Protein bars",
    one: "a protein bar",
    typical: "protein bar",
    intro:
      "You pay for the format: a typical bar costs more than three times as much per gram of protein as chicken breast from the meat counter. That can still be fair for something that lives in a bag and needs no fork.",
    tips: [
      "Look at the calories that come with 10 grams of protein. Some bars are close to candy with a protein claim.",
      "Collagen on the ingredient list raises the number on the front, but collagen is not a complete protein.",
      "Boxes of 12 are the usual size. A single bar at the register costs more than one from the box.",
    ],
    pack: { word: "bars in the box", servings: 12, protein: 20 },
  },
  {
    slug: "rtd-shakes",
    name: "Ready-to-drink protein shakes",
    short: "Shakes",
    one: "a ready-to-drink shake",
    typical: "protein shake",
    intro:
      "The same milk or pea protein as in a tub, already mixed and shelf-stable. The bottle is what makes it expensive: the protein costs roughly double what the powder does.",
    tips: [
      "Cases of 12 or 18 cost less per bottle than four-packs of the same shake.",
      "Costco and Sam's Club ask about a third less for the well-known shakes than the makers do in their own shops.",
      "Clear protein drinks and protein sodas carry 10 to 20 grams for the price of a 30 gram shake.",
    ],
    pack: { word: "bottles in the case", servings: 12, protein: 30 },
  },
  {
    slug: "jerky-meat-snacks",
    name: "Jerky and meat sticks",
    short: "Jerky",
    one: "a bag of jerky",
    typical: "meat snack",
    intro:
      "Dried meat keeps for months and is mostly protein. By the USDA's rule of thumb a pound of meat makes four ounces of jerky, and the price shows it.",
    tips: [
      "One-pound bags cost about half as much per gram as the small bags near the register.",
      "Meat sticks have more fat than jerky, so more calories come with the same protein.",
      "Salt adds up: an ounce of many brands holds about a quarter of the day's limit.",
    ],
    pack: { word: "servings in the bag", servings: 8, protein: 11 },
  },
  {
    slug: "canned-seafood",
    name: "Canned tuna, salmon and sardines",
    short: "Canned fish",
    one: "a can of tuna",
    typical: "can of fish",
    intro:
      "Fish that waits in the cupboard, already cooked. Chunk light tuna is the cheap one; salmon, sardines and mackerel cost more and bring omega-3 fats with them.",
    tips: [
      "Read the drained weight: a 5 oz can holds about 4 oz of fish.",
      "Light tuna has less mercury than albacore. The FDA counts it among the best choices, albacore among the good ones.",
      "Pouches cost more per gram than cans of the same tuna.",
    ],
    pack: { word: "cans in the pack", servings: 12, protein: 20 },
  },
  {
    slug: "greek-yogurt-cottage-cheese",
    name: "Greek yogurt and cottage cheese",
    short: "Yogurt",
    one: "a tub of Greek yogurt",
    typical: "yogurt",
    intro:
      "Strained milk with two to three times the protein of regular yogurt. Tubs of plain yogurt compete with chicken on price; single cups with fruit do not.",
    tips: [
      "Buy the 32 oz tub and add your own fruit. In the ads single cups cost about one and a half times as much per gram.",
      "Greek style is not a protected word: check for at least 15 grams of protein in 3/4 cup.",
      "Some store has both on sale nearly every week. Look at the ads before you buy.",
    ],
    pack: { word: "servings in the tub", servings: 5, protein: 16 },
  },
  {
    slug: "protein-cereal-snacks",
    name: "Protein cereal, chips and snacks",
    short: "Snacks",
    one: "a bag of protein chips",
    typical: "protein snack",
    intro:
      "Chips, popcorn, pastries, pancakes and cereal with milk, soy or pea protein mixed in. As snacks some are fine. As a way to buy protein they are expensive: the typical one costs more per gram than a protein bar.",
    tips: [
      "Compare it with the regular version. A few grams of protein rarely justify twice the price.",
      "Check the calories per 10 grams of protein: over 250 means it is mainly a snack.",
      "The front of the box often counts the milk you pour over the cereal. We count what is in the box.",
    ],
    pack: { word: "bags in the box", servings: 8, protein: 18 },
  },
  {
    slug: "nut-seed-butters",
    name: "Peanut butter and other nut butters",
    short: "Nut butter",
    one: "a jar of peanut butter",
    typical: "nut butter",
    intro:
      "Peanut butter is cheap, keeps for months and has seven to eight grams of protein in two tablespoons. It is also about half fat, so it brings 190 calories along with them.",
    tips: [
      "Powdered peanut butter has most of the fat pressed out: nearly the same protein for a third of the calories.",
      "Almond and cashew butter cost far more than peanut butter and have no more protein.",
      "Plain ground peanuts need no added sugar or palm oil. Stir, then keep it in the fridge.",
    ],
    pack: { word: "servings in the jar", servings: 35, protein: 7 },
  },
  {
    slug: "poultry-lean-meat",
    name: "Chicken, turkey, pork and beef",
    short: "Meat",
    one: "a pound of chicken",
    typical: "cut of meat",
    intro:
      "The meat counter sets the price everything else is measured against. Stores advertise chicken and pork below what they usually cost, so the week you buy matters as much as the cut.",
    tips: [
      "Bone-in cuts look cheaper than they are. We take the bone off before working out the price.",
      "Family packs are the cheapest way to buy breast and thighs. Freeze what you do not cook within two days.",
      "Pork tenderloin is about as lean as chicken breast, and pork loin in the ads often costs less than breast does on the shelf.",
    ],
    pack: { word: "servings in the pack", servings: 4, protein: 25 },
  },
  {
    slug: "eggs-dairy",
    name: "Eggs, milk and cheese",
    short: "Eggs and dairy",
    one: "a dozen eggs",
    typical: "dairy food",
    intro:
      "Eggs and milk have complete protein and are sold in every store. Their prices move more than any other food here: a dozen eggs has cost anywhere from $1.20 to more than $6 within the last ten years.",
    tips: [
      "A large egg has 6.3 grams of protein. The yolk holds more than two fifths of it.",
      "Skim and low-fat milk have the same protein as whole milk for fewer calories.",
      "Hard cheese is protein with a lot of fat. Low-fat cottage cheese and skim ricotta are leaner.",
    ],
    pack: { word: "eggs", servings: 12, protein: 6.3 },
  },
  {
    slug: "legumes-beans",
    name: "Beans, lentils and pantry staples",
    short: "Beans and pantry",
    one: "a bag of dried beans",
    typical: "bag of beans",
    intro:
      "Dried beans and lentils are the cheapest protein that is also good for you: they bring fiber, iron and potassium. Flour, pasta and rice are cheap per gram too, but nobody can eat enough of them for the protein.",
    tips: [
      "Dried beans cost less than half as much as canned ones. A pound makes about six cups cooked.",
      "Beans are low in the amino acid methionine, grains in lysine. Eaten over the same day they complete each other.",
      "Lentils need no soaking and cook in 20 minutes.",
    ],
    pack: { word: "servings in the bag", servings: 19, protein: 10 },
  },
  {
    slug: "tofu-tempeh-soy",
    name: "Tofu, tempeh and edamame",
    short: "Tofu and soy",
    one: "a block of tofu",
    typical: "block of tofu",
    intro:
      "Soy is the one common bean with complete protein. Tofu is pressed soy milk, tempeh is whole fermented beans, edamame is the young bean itself.",
    tips: [
      "Extra-firm and super-firm tofu have the most protein, because less water is left in the block.",
      "Tempeh has nearly twice the protein of tofu, and fiber.",
      "Frozen shelled edamame needs five minutes and brings about 18 grams of protein a cup.",
    ],
    pack: { word: "servings in the pack", servings: 5, protein: 10 },
  },
  {
    slug: "seafood-whole",
    name: "Fish and shrimp",
    short: "Fish and shrimp",
    one: "a pound of fish",
    typical: "piece of fish",
    intro:
      "White fish and shrimp are the leanest protein there is: 80 percent or more of their calories are protein. Salmon has more fat, and with it the omega-3s that most people eat too little of.",
    tips: [
      "Fish at the counter was often frozen too and thawed for display. Frozen fillets are no second choice.",
      "Check for a glaze: ice counts as weight on some bags. Good ones print the net weight without it.",
      "Tilapia, pollock and swai are the cheap ones. Cod and salmon cost a good deal more.",
    ],
    pack: { word: "servings in the bag", servings: 8, protein: 20 },
  },
];

export const CATEGORY = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c])) as Record<CategorySlug, Category>;

export const categoryOf = (slug: string): Category | undefined => CATEGORY[slug as CategorySlug];
