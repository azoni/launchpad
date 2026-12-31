import { article as hundredGrams } from "./100-grams-of-protein-a-day";
import { article as barsAndShakes } from "./are-protein-bars-and-shakes-worth-it";
import { article as in1942 } from "./food-prices-1942-and-now";
import { article as goodPrice } from "./good-price-for-protein-powder";
import { article as howMuch } from "./how-much-protein-and-what-it-costs";
import { article as label } from "./how-to-read-a-protein-label";
import { article as powderOrFood } from "./is-protein-powder-cheaper-than-eggs-or-chicken";
import { article as forADollar } from "./most-protein-for-a-dollar";
import { article as gramPerPound } from "./one-gram-of-protein-per-pound";
import { article as kinds } from "./pea-soy-casein-or-whey";
import { article as afterTraining } from "./protein-after-training";
import { article as tenYears } from "./protein-prices-ten-years";
import { article as insteadOfBeef } from "./protein-when-beef-is-expensive";
import type { Article } from "./types";
import { article as isolate } from "./whey-isolate-or-concentrate";
import { article as whyExpensive } from "./why-is-protein-powder-so-expensive";

/** The guides by subject. The first of each subject is the one to start with. */
export const SUBJECTS: { id: string; title: string; articles: Article[] }[] = [
  { id: "prices", title: "Prices", articles: [whyExpensive, goodPrice, insteadOfBeef, tenYears, in1942] },
  { id: "buying", title: "What to buy", articles: [forADollar, powderOrFood, label, isolate, kinds, barsAndShakes] },
  { id: "eating", title: "How much to eat", articles: [howMuch, hundredGrams, gramPerPound, afterTraining] },
];

export const ARTICLES: Article[] = SUBJECTS.flatMap((s) => s.articles);

export const articleBySlug = (slug: string) => ARTICLES.find((a) => a.slug === slug);
export const articlePath = (a: Pick<Article, "slug">) => `/blog/${a.slug}`;
