# MacroMarket

The unit price of protein. MacroMarket works out what 10 grams of protein cost in groceries,
powders, bars and shakes, and says whether a price is a good one.

Next.js (App Router), TypeScript, Tailwind v4, Firestore, Claude for the shopping helper, Netlify.
Live at https://macromarket-app.netlify.app

## Start

```bash
npm install
npm run dev
```

It runs without any settings: prices come from the files in `src/data/market`, and nothing is
stored. `.env.example` lists what each setting adds.

| Command | What it does |
| --- | --- |
| `npm run build` | builds the site |
| `npm run typecheck`, `npm run lint`, `npm test` | the checks to run before every change goes live |
| `npx tsx scripts/market/snapshot.ts ads` | fetches this week's supermarket ads into `src/data/market/ads.json` |
| `npx tsx scripts/market/snapshot.ts bls` | fetches the monthly US average prices into `src/data/market/bls.json` |
| `npx tsx scripts/market/snapshot.ts lists` | asks the makers' shops for their prices and writes `src/data/market/lists.json` |
| `npx tsx scripts/announce.ts` | after a go-live: tells the search engines in IndexNow about every page (`--send` to do it) |

## Where the prices come from

| Prices | Source | How they get here |
| --- | --- | --- |
| US averages for 23 groceries | Bureau of Labor Statistics, monthly | refreshed by itself |
| Supermarket ads of the week | USDA Agricultural Marketing Service, six reports | refreshed by itself |
| List prices of powders, bars and shakes | the makers' own shops | refreshed by itself, 24 products a run |
| Costco and Sam's Club | published prices and savings books | by hand, in `src/data/clubs.json` |
| Amazon | Amazon's Creators API only | by itself, once Amazon opens the API to the account; until then pages only link to Amazon |

`netlify/functions/market.mts` runs twice a day and calls `/api/admin/market` once for every source.
New prices go to Firestore, and pages use whichever is newer, the stored copy or the file. If a
source fails or sends something that can't be right, the old price stays. The admin page at `/admin`
shows what each run said and has a button for every source.

USDA's server answers Netlify's servers with a refusal for the six ad reports (seen on December 31,
2026). Until the site asks USDA's official data interface, which wants a key, run `snapshot.ts ads`
on another computer and publish.

**The price scale** (`src/lib/catalog/yardstick.ts`) compares a product with others of its kind. A
great price is no more than a warehouse club asks on an ordinary day, a good one is among the
cheapest quarter of the makers' list prices, and a high one is dearer than 70 percent of them. A
deal is a club's price and at least a tenth below the maker's own.

**The front page** opens with the cheapest whey, plant powder, bar and shake that its maker has in stock
and that has a checked page on Amazon (`src/lib/catalog/bestBuys.ts`). Each says how much cheaper it is
than a typical one, which is the middle of all the makers' prices we know of its kind. Chosen by hand
are only the brands people know that stand beside it.

**Links to Amazon** stand beside the price up to which a product is worth buying. `src/lib/catalog/deals.ts`
chooses the products and works out that price. `src/lib/catalog/order.ts` makes the links: a product's
own page where its number was checked against the title, a search for its name otherwise, and for
fresh food that Whole Foods lists on Amazon a second search in that store. What only Costco, Sam's
Club or Walmart sell has no link. Amazon's rules shape the rest: no Amazon price without the API,
none older than a day, no star ratings, no Amazon pictures in the repo.

**Photos.** Food is from Unsplash and loads from its server (`src/lib/photos.ts`); a few old ones are
from the Library of Congress, in `public/photos`. Packages are photos that buyers took for Open Food
Facts (CC BY-SA 3.0). They are listed in `src/data/packPhotos.json`, stand in `public/photos/packages`,
and appear only with their credit line. A product without a photo of its own is shown without one.

## Changing things

- **A product:** one line in `src/data/products.json`. If the maker sells it, its price goes into
  `src/data/market/lists.json` with the shop's host, handle and variant.
- **A product that is gone:** set `gone` and `see` and keep the page. For an address that no longer
  exists, add a line to `src/data/moved.json`, which makes it a redirect.
- **A club's price or sale:** `src/data/clubs.json`. A sale shows from its first to its last day and
  then disappears by itself. Change `checked` too.
- **A guide:** a file in `src/articles`, listed in `src/articles/index.ts`. Figures are worked out
  from the current prices, so a sentence should still be true when they change.
- **The address of the site:** the setting `NEXT_PUBLIC_APP_URL`. The Netlify address then forwards
  to the new one.

`npm test` checks the data as well as the code: figures in a believable range, links and redirects
that lead somewhere, the pins within Pinterest's limits, sentences that hold without this week's ads.

## For search engines, assistants and readers

`/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt`, `/feed.xml`, and the price index as
`/price-index/data.csv` and `/price-index/ads.csv` (CC BY 4.0). Every page has its own preview
picture from `/card`.

## Social media

- **Pinterest** reads one feed for each board, `/pins/<board>.xml`, and posts new entries by itself.
  `src/data/pins.json` is the calendar. Once a board is connected, a pin keeps its id and its board.
- **Every week** the admin page has a picture and a text about the cheapest protein in the ads,
  written from the figures.

## Privacy

Views and clicks on Amazon links are counted for the whole site, without cookies. Questions to the
shopping helper are stored to improve it; `/privacy` says so. The keys stay on the server, and
`npm test` fails if one is meant for the browser.

## Going live

App of the `azoni/launchpad` monorepo, Netlify base directory `macromarket`. A push to `main`
publishes nothing by itself: the site is published with Netlify's command-line program, started in
the repository's top folder.

`netlify deploy --build` puts it on a test address. Look at that first, then publish. The upload takes
a few minutes, and `netlify/plugins/keep-functions` keeps the packed server valid for that long.
