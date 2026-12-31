import { articleBySlug } from "@/articles";
import { categoryOf } from "@/lib/catalog/categories";
import { pairBySlug, pairItems } from "@/lib/catalog/compare";
import { listBySlug, rankList } from "@/lib/catalog/lists";
import type { Priced } from "@/lib/catalog/prices";
import { averagesOf, getShop, weekOf, type Shop } from "@/lib/catalog/shop";
import { ogItems, packSize, payAtMost, priceNote, shortName } from "@/lib/catalog/words";
import { grams, unitPrice, whole } from "@/lib/format";
import { ArticleCard, CompareCard, draw, LabelPoster, loadPhoto, PhotoCard, PIN, POST, Poster, ProductCard, ShelfCard } from "@/lib/og";
import { pinById } from "@/lib/pins";
import { weekNote } from "@/lib/social";

/**
 * The pictures that stand beside a link when somebody shares a page: /card/food/large-eggs-dozen.png
 * and so on. Drawn on the first request, then kept for a day.
 */
export const dynamic = "force-static";
export const revalidate = 86400;
export const generateStaticParams = () => [];

const WEEK = "in this week's supermarket ads";
const USUAL = "what 10 grams of protein cost";

function product(item: Priced, shop: Shop) {
  const { price } = item;
  const limit = payAtMost(item, shop);
  const detail = [packSize(item), `${grams(item.protein)} of protein per serving`].filter(Boolean).join(", ");
  const same = { name: shortName(item), detail, pack: item.pack };
  if (price) {
    return (
      <ProductCard {...same} figure={unitPrice(price.per10)} figureNote="for 10 grams of protein" price={unitPrice(price.cents)} priceNote={priceNote(price, item)} />
    );
  }
  if (limit) {
    return (
      <ProductCard
        {...same}
        figure={limit.text}
        figureNote={`or less is a ${limit.store ? "deal" : "good price"}`}
        priceNote={`for ${whole(item.total)} grams of protein${limit.store ? `: what the same protein costs at ${limit.store} on an ordinary day` : ""}`}
      />
    );
  }
  return (
    <ProductCard
      {...same}
      detail={packSize(item) ?? undefined}
      figure={grams(item.protein)}
      figureNote="of protein in one serving"
      priceNote={`${item.kcal == null ? "" : `${item.kcal} calories, `}serving: ${item.serving}`}
    />
  );
}

function category(slug: string, shop: Shop) {
  const c = categoryOf(slug);
  if (!c) return null;
  const inside = shop.items.filter((i) => i.category === c.slug);
  const onSale = inside.filter((i) => i.ad).sort((a, b) => a.ad!.per10 - b.ad!.per10);
  const week = onSale.length >= 4;
  const items = week ? ogItems(onSale, 5, true) : ogItems(inside, 5);
  return items.length < 3 ? (
    <ArticleCard title={`${c.name}: what is in it, and what to pay`} packs={inside.slice(0, 2).map((i) => i.pack)} />
  ) : (
    <ShelfCard title={c.name} note={week ? WEEK : USUAL} items={items} />
  );
}

/** pages that are not made from one product or list */
function page(name: string, shop: Shop) {
  const { running, lines } = weekOf(shop);
  const week = lines.length ? ogItems(lines.map((a) => a.item), 5, true) : ogItems(averagesOf(shop), 5);
  const note = running ? WEEK : lines.length ? "in the last supermarket ads" : USUAL;
  const packs = week.map((i) => i.pack);
  switch (name) {
    case "home":
      return <ShelfCard title="What protein really costs" note={note} items={week} />;
    case "this-week":
      return <ShelfCard title={running ? "The cheapest protein this week" : "The cheapest protein in the ads"} note={note} items={week} />;
    case "checker":
      return <ArticleCard title="Is it a good price for the protein in it?" packs={[{ kind: "tub", color: "blue", label: "$54.99?" }]} />;
    case "price-index":
      return <ArticleCard title="The protein price index: what 10 grams cost, month by month" packs={packs.slice(0, 2)} />;
    case "calculator":
      return <ArticleCard title="How much protein do you need, and what does it cost?" packs={[{ kind: "breast", color: "red", label: "Chicken" }, { kind: "tub", color: "blue", label: "Whey" }]} />;
    case "deals":
      return <ArticleCard title="Protein deals on Amazon, and the price that makes them one" packs={[{ kind: "barbox", color: "red", label: "Bars" }, { kind: "tub", color: "navy", label: "Whey" }]} />;
    case "about":
      return <ArticleCard title="Price ÷ protein × 10: how we work out what protein costs" packs={[{ kind: "eggs", color: "sky", label: "Eggs" }, { kind: "tub", color: "blue", label: "Whey" }]} />;
    case "faq":
      return <ArticleCard title="Questions about protein and its price, answered with numbers" packs={[{ kind: "breast", color: "red", label: "Chicken" }, { kind: "beans", color: "green", label: "Beans" }]} />;
    case "coach":
      return <ArticleCard title="Ask for cheap protein that fits your day" packs={[{ kind: "barbox", color: "red", label: "Bars" }, { kind: "cans", color: "teal", label: "Tuna" }]} />;
    case "compare":
      return <ArticleCard title="Two foods side by side: which protein is cheaper?" packs={[{ kind: "eggs", color: "sky", label: "Eggs" }, { kind: "breast", color: "red", label: "Chicken" }]} />;
    case "guides":
      return <ArticleCard title="Protein prices, explained with real numbers" packs={[{ kind: "tub", color: "blue", label: "Whey" }, { kind: "cup", color: "teal", label: "Yogurt" }]} />;
    default:
      return null;
  }
}

export async function GET(_: Request, { params }: { params: Promise<{ kind: string; name: string }> }) {
  const { kind, name: file } = await params;
  if (!file.endsWith(".png")) return new Response("Not found", { status: 404 });
  const name = file.slice(0, -4);
  const shop = await getShop();

  // the week's picture for Instagram
  if (kind === "post" && name === "this-week") {
    const { running, lines } = weekOf(shop);
    if (!lines.length) return new Response("Not found", { status: 404 });
    return draw(
      <Poster size={POST} title={running ? "The cheapest protein this week" : "The cheapest protein in the last ads"} items={ogItems(lines.map((l) => l.item), 6, true)} note={weekNote(shop)} />,
      POST,
    );
  }

  if (kind === "pin") {
    const picture = pinById(name, shop)?.picture;
    if (!picture || picture.form === "photo") return new Response("Not found", { status: 404 });
    if (picture.form === "shelf") return draw(<Poster size={PIN} {...picture} />, PIN);
    return draw(<LabelPoster size={PIN} {...picture} photo={picture.photo && (await loadPhoto(picture.photo))} />, PIN);
  }

  if (kind === "guide") {
    const article = articleBySlug(name);
    if (!article) return new Response("Not found", { status: 404 });
    const { title, packs, photo } = article;
    return draw(photo ? <PhotoCard title={title} photo={await loadPhoto(photo)} /> : <ArticleCard title={title} packs={packs} />);
  }

  const card = (() => {
    switch (kind) {
      case "food": {
        const item = shop.byId.get(name);
        return item ? product(item, shop) : null;
      }
      case "category":
        return category(name, shop);
      case "best": {
        const list = listBySlug(name);
        if (!list) return null;
        const items = ogItems(rankList(list, shop), 5);
        return items.length < 3 ? <ArticleCard title={list.question} packs={rankList(list, shop).slice(0, 3).map((i) => i.pack)} /> : <ShelfCard title={list.question} note={USUAL} items={items} />;
      }
      case "compare": {
        const pair = pairBySlug(name);
        const both = pair && pairItems(shop, pair);
        if (!both) return null;
        const items = both.flatMap((i) => ogItems([i], 1));
        return items.length === 2 ? <CompareCard items={[items[0], items[1]]} /> : <ArticleCard title={`${shortName(both[0])} or ${shortName(both[1])}?`} packs={both.map((i) => i.pack)} />;
      }
      case "page":
        return page(name, shop);
      default:
        return null;
    }
  })();
  return card ? draw(card) : new Response("Not found", { status: 404 });
}
