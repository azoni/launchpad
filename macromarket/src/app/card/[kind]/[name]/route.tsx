import type { ReactElement } from "react";
import { articleBySlug } from "@/articles";
import { categoryOf } from "@/lib/catalog/categories";
import { pairBySlug, pairItems } from "@/lib/catalog/compare";
import { dealLines, ON_PICTURE } from "@/lib/catalog/deals";
import { listBySlug, rankList } from "@/lib/catalog/lists";
import type { Priced } from "@/lib/catalog/prices";
import { averagesOf, getShop, weekOf, type Shop } from "@/lib/catalog/shop";
import { packSize, payAtMost, priceText, rowOf, rowsOf, shortName } from "@/lib/catalog/words";
import { grams, unitPrice, whole, wholeDollars } from "@/lib/format";
import { BESIDE, BESIDE_TITLE, draw, HALF, ListCard, loadPhoto, PairCard, PIN, POST, Poster, posterCut, ProductCard, TitleCard, type Row } from "@/lib/og";
import { AISLE_PHOTO, foodPhoto, GUIDE_PHOTO, LIST_PHOTO, PAGE_PHOTO, type Photo } from "@/lib/photos";
import { pinById } from "@/lib/pins";
import { weekNote } from "@/lib/social";

/**
 * The pictures that stand beside a link when somebody shares a page: /card/food/large-eggs-dozen.png
 * and so on. Drawn on the first request, then kept for a day.
 */
export const dynamic = "force-static";
export const revalidate = 86400;
export const generateStaticParams = () => [];

const WEEK = "for 10 grams of protein, in this week's ads";
const USUAL = "for 10 grams of protein";
/** previews stand small in a chat or a feed, so a lighter photo will do: with it all of them stay under 600 KB */
const LIGHT = 0.36;

const titleCard = async (title: string, photo: Photo | null | undefined) => <TitleCard title={title} photo={await loadPhoto(photo, BESIDE_TITLE, LIGHT)} />;

/** A list with its prices. With fewer than three of them the headline stands alone. */
const listCard = async (title: string, note: string, rows: Row[], photo: Photo | null | undefined) =>
  rows.length < 3 ? titleCard(title, photo) : <ListCard title={title} note={note} rows={rows} photo={await loadPhoto(photo, BESIDE, LIGHT)} />;

async function product(item: Priced, shop: Shop) {
  const { price } = item;
  const limit = payAtMost(item, shop);
  const size = packSize(item);
  const same = {
    name: shortName(item),
    detail: [size, `${grams(item.protein)} of protein per serving`].filter(Boolean).join(", "),
    photo: await loadPhoto(foodPhoto(item.id), BESIDE, LIGHT),
  };
  if (price) return <ProductCard {...same} figure={unitPrice(price.per10)} figureNote="for 10 grams of protein" small={priceText(price, item)} />;
  if (limit) {
    return (
      <ProductCard
        {...same}
        figure={limit.text}
        figureNote={`or less is a ${limit.store ? "deal" : "good price"}`}
        small={`It holds ${whole(item.total)} grams of protein.${limit.store ? ` That much costs ${limit.text} at ${limit.store} on an ordinary day.` : ""}`}
      />
    );
  }
  return (
    <ProductCard
      {...same}
      detail={size ?? undefined}
      figure={grams(item.protein)}
      figureNote="of protein in one serving"
      small={`${item.kcal == null ? "" : `${item.kcal} calories. `}Serving: ${item.serving}`}
    />
  );
}

function category(slug: string, shop: Shop) {
  const c = categoryOf(slug);
  if (!c) return null;
  const inside = shop.items.filter((i) => i.category === c.slug);
  const onSale = inside.filter((i) => i.ad).sort((a, b) => a.ad!.per10 - b.ad!.per10);
  const week = onSale.length >= 4;
  return listCard(c.name, week ? WEEK : USUAL, week ? rowsOf(onSale, 4, true) : rowsOf(inside, 4), AISLE_PHOTO[c.slug]);
}

async function compare(slug: string, shop: Shop) {
  const pair = pairBySlug(slug);
  const both = pair && pairItems(shop, pair);
  if (!both) return null;
  const rows = both.flatMap((i) => rowOf(i).map((r) => ({ ...r, name: shortName(i) })));
  const photos = both.flatMap((i) => foodPhoto(i.id) ?? []);
  if (rows.length < 2) return titleCard(`${shortName(both[0])} or ${shortName(both[1])}?`, photos[0] ?? AISLE_PHOTO[both[0].category]);
  const loaded = photos.length === 2 ? await Promise.all(photos.map((p) => loadPhoto(p, HALF, LIGHT))) : [];
  return <PairCard items={rows} photos={loaded.flatMap((p) => p ?? [])} />;
}

/** pages that are not made from one product or list */
const TITLES: Record<string, string> = {
  checker: "Is it a good price for the protein in it?",
  "price-index": "The protein price index: what 10 grams cost, month by month",
  calculator: "How much protein do you need, and what does it cost?",
  deals: "Protein deals on Amazon, and the price that makes them one",
  about: "How we work out what protein costs",
  faq: "Questions about protein and its price, answered with numbers",
  coach: "Ask for cheap protein that fits your day",
  compare: "Two foods side by side: which protein is cheaper?",
  guides: "Protein prices, explained with real numbers",
};

function page(name: string, shop: Shop) {
  if (name === "home") {
    const rows = ON_PICTURE.flatMap(([id, words]) => dealLines(shop, [id]).map(({ deal }) => ({ name: words, value: wholeDollars(deal) })));
    return listCard("What to pay for protein powder, bars and shakes", "at this price or less it is a deal", rows, PAGE_PHOTO.home);
  }
  if (name === "this-week") {
    const { running, lines } = weekOf(shop);
    const items = lines.length ? lines.map((a) => a.item) : averagesOf(shop);
    const note = running ? WEEK : lines.length ? "for 10 grams of protein, in the last ads" : USUAL;
    return listCard(running ? "The cheapest protein this week" : "The cheapest protein in the ads", note, rowsOf(items, 4, lines.length > 0), foodPhoto(items[0].id) ?? PAGE_PHOTO["this-week"]);
  }
  return TITLES[name] ? titleCard(TITLES[name], PAGE_PHOTO[name]) : null;
}

/** Also for a photo of which one half cannot be had: then the picture goes without any. */
async function poster(size: typeof PIN, table: { title: string; head?: string; rows: Row[]; note: string; photos: Photo[] }) {
  const cut = posterCut(size, table.rows.length, Boolean(table.head), table.photos.length);
  const loaded = (await Promise.all(table.photos.map((p) => loadPhoto(p, cut.photo)))).flatMap((p) => p ?? []);
  return draw(<Poster size={size} {...table} photos={loaded.length === table.photos.length ? loaded : []} />, size);
}

function cardOf(kind: string, name: string, shop: Shop): Promise<ReactElement | null> | null {
  switch (kind) {
    case "food": {
      const item = shop.byId.get(name);
      return item ? product(item, shop) : null;
    }
    case "category":
      return category(name, shop);
    case "best": {
      const list = listBySlug(name);
      return list ? listCard(list.question, USUAL, rowsOf(rankList(list, shop), 4), LIST_PHOTO[name]) : null;
    }
    case "compare":
      return compare(name, shop);
    case "guide": {
      const article = articleBySlug(name);
      return article ? titleCard(article.title, GUIDE_PHOTO[name]) : null;
    }
    case "page":
      return page(name, shop);
    default:
      return null;
  }
}

export async function GET(_: Request, { params }: { params: Promise<{ kind: string; name: string }> }) {
  const { kind, name: file } = await params;
  const missing = () => new Response("Not found", { status: 404 });
  if (!file.endsWith(".png")) return missing();
  const name = file.slice(0, -4);
  const shop = await getShop();

  // the week's picture for Instagram
  if (kind === "post" && name === "this-week") {
    const { running, lines } = weekOf(shop);
    if (!lines.length) return missing();
    const items = lines.map((l) => l.item);
    return poster(POST, {
      title: running ? "The cheapest protein this week" : "The cheapest protein in the last ads",
      head: "10 g of protein",
      rows: rowsOf(items, 5, true),
      note: weekNote(shop),
      photos: [foodPhoto(items[0].id) ?? PAGE_PHOTO["this-week"]],
    });
  }

  if (kind === "pin") {
    const picture = pinById(name, shop)?.picture;
    return picture?.form === "table" ? poster(PIN, picture) : missing();
  }

  const card = await cardOf(kind, name, shop);
  return card ? draw(card) : missing();
}
