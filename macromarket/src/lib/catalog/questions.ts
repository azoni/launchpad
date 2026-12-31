import { dayName, dollars, monthName, unitPrice, wholeDollars } from "@/lib/format";
import { GOALS, gramsFor } from "@/lib/nutrition";
import type { Question } from "@/lib/seo";
import { CATEGORY } from "./categories";
import { CLUBS, clubSales, roundDown } from "./clubs";
import { perOne } from "./prices";
import { kcalPer10 } from "./products";
import { adsOf, anchors, averagesOf, weekOf, type Shop } from "./shop";
import type { CategorySlug } from "./types";
import { capital, perUnit, said, shortName, spoken } from "./words";
import { quantile } from "./yardstick";

/** Questions about one aisle, answered with today's figures. */
export function categoryQuestions(shop: Shop, slug: CategorySlug): Question[] {
  const c = CATEGORY[slug];
  const name = c.name.toLowerCase();
  const items = shop.items.filter((i) => i.category === slug);
  const y = shop.yardsticks[slug];
  const { breast } = anchors(shop);
  const breastPrice = breast.price!;
  const out: Question[] = [];
  /** a typical pack at that price for 10 g of protein */
  const packAt = (per10: number) => wholeDollars(roundDown((per10 * c.pack.servings * c.pack.protein) / 10));

  if (y) {
    const [first, second] = items.filter((i) => i.price?.kind === "maker");
    out.push({
      q: `What is a good price for ${name}?`,
      a: `${unitPrice(y.good)} or less for 10 grams of protein. Three out of four of the ${y.prices.length} makers' list prices we track are higher; they run from ${unitPrice(y.prices[0])} to ${unitPrice(y.prices.at(-1)!)}. For a pack with ${c.pack.servings} servings of ${c.pack.protein} grams it means ${packAt(y.good)}.${y.club ? ` It is a deal at ${unitPrice(y.great)}, or ${packAt(y.great)}: no more than Costco or Sam's Club ask on an ordinary day.` : ""}`,
    });
    out.push({
      q: `Which ${c.short.toLowerCase().replace(/s$/, "")} has the cheapest protein?`,
      a: `By makers' list prices, ${said(first)} at ${unitPrice(first.price!.per10)} for 10 grams of protein, followed by ${said(second)} at ${unitPrice(second.price!.per10)}. Stores and Amazon may sell either for less.`,
    });
    const times = quantile(y.prices, 0.5) / breastPrice.per10;
    out.push({
      q: `Is it cheaper than chicken breast?`,
      a:
        y.great < breastPrice.per10
          ? `The cheapest ones are. Boneless chicken breast costs ${unitPrice(breastPrice.per10)} for 10 grams of protein at the US average of ${dollars(breastPrice.cents)} a pound.`
          : `No. Boneless chicken breast costs ${unitPrice(breastPrice.per10)} for 10 grams of protein at the US average of ${dollars(breastPrice.cents)} a pound (${monthName(breastPrice.date)}). The middle list price here is ${times.toFixed(1)} times that.`,
    });
  } else {
    const ads = adsOf(shop).filter(({ item }) => item.category === slug);
    if (ads.length > 1) {
      const [a, b] = ads;
      out.push({
        q: `What is cheapest this week?`,
        a: `In this week's supermarket ads, ${spoken(a.item)}: ${perUnit(perOne(a.item.ad!), a.food.unit)}, which is ${unitPrice(a.item.ad!.per10)} for 10 grams of protein. Next: ${spoken(b.item)} at ${perUnit(perOne(b.item.ad!), b.food.unit)}, or ${unitPrice(b.item.ad!.per10)}.`,
      });
    }
    const averages = items.filter((i) => i.price?.kind === "average" && i.price.units === 1);
    if (averages.length > 1) {
      out.push({
        q: `What does it cost on average?`,
        a: `${averages
          .slice(0, 3)
          .map((i) => `${capital(spoken(i))}: ${perUnit(perOne(i.price!), i.price!.food!.unit)}, or ${unitPrice(i.price!.per10)} for 10 grams of protein`)
          .join(". ")}. These are US averages for ${monthName(averages[0].price!.date)} from the Bureau of Labor Statistics.`,
      });
    }
  }

  const lean = items
    .flatMap((i) => (kcalPer10(i) == null ? [] : [{ i, kcal: kcalPer10(i)! }]))
    .sort((a, b) => a.kcal - b.kcal)[0];
  if (lean) {
    out.push({
      q: `Which one has the fewest calories for its protein?`,
      a: `${shortName(lean.i)}: ${Math.round(lean.kcal)} calories come with 10 grams of protein. Pure protein has 40.`,
    });
  }
  return out;
}

/** What people ask about prices, about protein and about this site. */
export function siteQuestions(shop: Shop): { prices: Question[]; protein: Question[]; site: Question[] } {
  const { breast, eggs, beef } = anchors(shop);
  const { bls, ads, lists } = shop.market;
  const { running, lines: week } = weekOf(shop);
  const usual = averagesOf(shop).slice(0, 3);
  const middle = quantile(shop.yardsticks["whey-protein"]!.prices, 0.5);
  const sale = clubSales().find((s) => s.category === "whey-protein");
  const checked = Object.values(lists.prices).map((p) => p.checked).sort().at(-1)!;
  const until = Object.values(ads.items).map((i) => i.to).sort().at(-1)!;
  const [adult, train] = GOALS;
  const minimum = GOALS.at(-1)!;
  const at = (g: typeof adult) => gramsFor(150, g);

  const prices: Question[] = [
    {
      q: "What is the cheapest protein right now?",
      a: `${
        week.length > 2
          ? `In ${running ? "this week's" : "the last"} supermarket ads: ${spoken(week[0].item)} at ${unitPrice(week[0].item.ad!.per10)} for 10 grams of protein, then ${spoken(week[1].item)} at ${unitPrice(week[1].item.ad!.per10)} and ${spoken(week[2].item)} at ${unitPrice(week[2].item.ad!.per10)}. Without a sale, at`
          : "For 10 grams of protein, at"
      } US average prices: ${usual.map((i) => `${said(i)} at ${unitPrice(i.price!.per10)}`).join(", ")}.`,
    },
    {
      q: "Is protein powder cheaper than eggs or chicken?",
      a: `${middle > breast.price!.per10 && middle > eggs.price!.per10 ? "Not at the moment" : "Some of it is"}. 10 grams of protein cost ${unitPrice(eggs.price!.per10)} from eggs and ${unitPrice(breast.price!.per10)} from boneless chicken breast at US average prices, and ${unitPrice(middle)} from whey powder at the middle of the makers' list prices.${sale ? ` The best powder deal we know of, ${sale.brand} at ${sale.store} for ${dollars(sale.sale.cents)}, comes to ${unitPrice(sale.per10)}.` : ""} ${beef.price!.per10 > middle ? "Ground beef costs more than most powder" : "Ground beef costs about the same as powder"}: ${unitPrice(beef.price!.per10)}.`,
    },
    {
      q: "How is the price of 10 grams of protein worked out?",
      a: `Price divided by the grams of protein in the pack, times ten. A dozen eggs at ${dollars(eggs.price!.cents)} holds ${Math.round(eggs.total)} grams of protein, which makes ${unitPrice(eggs.price!.per10)}.`,
    },
    {
      q: "Do bones and shells count?",
      a: "No, they are taken off first. A drumstick is one third bone, so a pound of drumsticks gives you two thirds of a pound to eat. Fat, skin and gristle are not taken off.",
    },
    {
      q: "How old are the prices?",
      a: `Average store prices come out once a month; the newest are for ${monthName(bls.latest)}. Supermarket ads change every week; the newest we have ${running ? "run" : "ran"} until ${dayName(until)}. Makers' list prices were last checked on ${dayName(checked)}, the sales at Costco and Sam's Club on ${dayName(CLUBS.checked)}. Each price says which one it is.`,
    },
    {
      q: "Why is there no Amazon price?",
      a: "Amazon changes prices all day and lets a site show them only through its own data service. So we say which price would be a deal for a pack, and the button takes you to the page where Amazon shows today's price.",
    },
    {
      q: "Why does a product have no price here?",
      a: "Because its maker does not sell it in a web shop of its own, and nobody else publishes a price we can stand behind. Its page still shows what is in it, and has a field where you type the price you see.",
    },
  ];

  const protein: Question[] = [
    {
      q: "How much protein do I need a day?",
      a: `Healthy adults should get at least 0.8 grams for each kilogram of body weight, or ${at(minimum).low} grams at 150 pounds. The US Dietary Guidelines for 2025 to 2030 recommend more: 1.2 to 1.6 grams, which is ${at(adult).low} to ${at(adult).high} grams at 150 pounds. People who train are advised to eat ${at(train).low} to ${at(train).high} grams at that weight. With an illness, in pregnancy or on a medicine for weight loss, ask a doctor.`,
    },
    {
      q: "Does all protein count the same?",
      a: "On the label yes, in the body not quite. The grams on a label count every kind of protein. The percentage of the Daily Value beside them is corrected for quality, so compare that when two products look alike. Collagen is the clearest case: it scores zero, because it lacks one of the building blocks the body cannot make.",
    },
    {
      q: "Do I need powder, bars or shakes?",
      a: "No. Ordinary food does the job and is usually cheaper. Powder, bars and shakes are for times when you cannot or do not want to cook.",
    },
  ];

  const site: Question[] = [
    {
      q: "How does MacroMarket earn money?",
      a: "With a commission from Amazon when somebody buys through a link here. It costs you nothing. It changes no ranking: the order comes from the prices, whether a product has a link or not.",
    },
    {
      q: "Can I order chicken, eggs and other fresh food here?",
      a: "Through our links, in many places. Amazon delivers fresh food in more than 2,300 US cities and towns, and Whole Foods sells through Amazon as well. Every fresh food here has a link to Amazon, many have one to Whole Foods. What you find there and what delivery costs depends on your ZIP code.",
    },
    {
      q: "Do the photos show the real products?",
      a: "Yes. Photos of packages come from people who bought the product and shared them on Open Food Facts; the size or the flavor can be another one. Chicken, eggs, beans and other plain foods have a photo of the food itself. Where we have no good photo, there is none.",
    },
    {
      q: "May I use your numbers?",
      a: "Yes. The price index has files with every number, free to use under the license CC BY 4.0: name MacroMarket and link to it. The prices of the Bureau of Labor Statistics and the USDA inside them are in the public domain.",
    },
  ];

  return { prices, protein, site };
}
