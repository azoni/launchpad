"use client";

import { useDeferredValue, useEffect, useId, useMemo, useState } from "react";
import type { Row } from "@/lib/catalog/rows";
import type { CategorySlug, DietTag } from "@/lib/catalog/types";
import { ProductTable } from "./ProductTable";

const STEP = 40;

const DIETS: { tag: DietTag; name: string }[] = [
  { tag: "vegan", name: "Vegan" },
  { tag: "vegetarian", name: "Vegetarian" },
  { tag: "gluten-free", name: "Gluten free" },
  { tag: "dairy-free", name: "Dairy free" },
  { tag: "low-carb", name: "Low carb" },
];

const SORTS = {
  price: { name: "Cheapest protein", by: (a: Row, b: Row) => (a.per10 ?? 1e9) - (b.per10 ?? 1e9) },
  lean: { name: "Fewest calories", by: (a: Row, b: Row) => (a.kcal ?? 1e9) - (b.kcal ?? 1e9) },
  protein: { name: "Most protein per serving", by: (a: Row, b: Row) => b.protein - a.protein },
  name: { name: "Name", by: (a: Row, b: Row) => a.name.localeCompare(b.name) },
};
type Sort = keyof typeof SORTS;

/** What most people come for: the list starts with these aisles. */
const FIRST = {
  value: "powders-bars-shakes",
  name: "Powder, bars, shakes",
  aisles: ["whey-protein", "plant-protein", "protein-bars", "rtd-shakes"] satisfies CategorySlug[] as CategorySlug[],
};
const ALL = "all";

const plain = (text: string) => text.toLowerCase().normalize("NFD").replace(/[^a-z0-9% ]+/g, " ");

/** Every product, searched and sorted in the browser. */
export function ProductFinder({ rows, aisles }: { rows: Row[]; aisles: { slug: CategorySlug; name: string }[] }) {
  const id = useId();
  const [text, setText] = useState("");
  const [chosen, setChosen] = useState<string | null>(null);
  const [diet, setDiet] = useState("");
  const [sort, setSort] = useState<Sort>("price");
  const [shown, setShown] = useState(STEP);
  const wanted = useDeferredValue(text);
  // until the visitor chooses an aisle, a search looks in all of them
  const aisleFor = (search: string) => chosen ?? (plain(search).trim() ? ALL : FIRST.value);
  const aisle = aisleFor(wanted);

  // a link or a search engine may bring a search along
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    if (q.get("q")) setText(q.get("q")!);
    if ([ALL, FIRST.value, ...aisles.map((a) => a.slug)].includes(q.get("aisle")!)) setChosen(q.get("aisle"));
    if (DIETS.some((d) => d.tag === q.get("diet"))) setDiet(q.get("diet")!);
    if (q.get("sort") && q.get("sort")! in SORTS) setSort(q.get("sort") as Sort);
  }, [aisles]);

  const names = useMemo(() => new Map(rows.map((r) => [r.id, plain(`${r.name} ${r.size ?? ""}`)])), [rows]);
  const found = useMemo(() => {
    const words = plain(wanted).split(" ").filter(Boolean);
    const here = (r: Row) => aisle === ALL || (aisle === FIRST.value ? FIRST.aisles.includes(r.category) : r.category === aisle);
    return rows
      .filter((r) => here(r) && (!diet || r.diet.includes(diet as DietTag)) && words.every((w) => names.get(r.id)!.includes(w)))
      .sort(SORTS[sort].by);
  }, [rows, names, wanted, aisle, diet, sort]);

  function change(set: (v: string) => void, name: string, value: string) {
    set(value);
    setShown(STEP);
    const url = new URL(window.location.href);
    if (value) url.searchParams.set(name, value);
    else url.searchParams.delete(name);
    window.history.replaceState(null, "", url);
  }

  return (
    <div>
      <form
        role="search"
        className="panel grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.6fr_1.6fr_1fr_1.3fr]"
        onSubmit={(e) => e.preventDefault()}
      >
        <label htmlFor={`${id}q`} className="grid gap-1 font-semibold sm:max-lg:col-span-2">
          Search
          <input
            id={`${id}q`}
            type="search"
            className="field font-normal"
            placeholder="chicken, Quest, isolate 5 lb"
            value={text}
            onChange={(e) => change(setText, "q", e.target.value)}
          />
        </label>
        <label htmlFor={`${id}a`} className="grid gap-1 font-semibold">
          Aisle
          <select id={`${id}a`} className="field font-normal" value={aisleFor(text)} onChange={(e) => change(setChosen, "aisle", e.target.value)}>
            <option value={FIRST.value}>{FIRST.name}</option>
            <option value={ALL}>All aisles</option>
            {aisles.map((a) => (
              <option key={a.slug} value={a.slug}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={`${id}d`} className="grid gap-1 font-semibold">
          Diet
          <select id={`${id}d`} className="field font-normal" value={diet} onChange={(e) => change(setDiet, "diet", e.target.value)}>
            <option value="">Any</option>
            {DIETS.map((d) => (
              <option key={d.tag} value={d.tag}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={`${id}s`} className="grid gap-1 font-semibold sm:max-lg:col-span-2">
          Sort by
          <select id={`${id}s`} className="field font-normal" value={sort} onChange={(e) => change((v) => setSort(v as Sort), "sort", e.target.value)}>
            {Object.entries(SORTS).map(([key, s]) => (
              <option key={key} value={key}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      </form>

      <p className="mt-5" role="status">
        <b>{found.length}</b> {found.length === 1 ? "product" : "products"}
      </p>
      {found.length ? (
        <ProductTable rows={found.slice(0, shown)} caption="Products" source="products" className="mt-3" />
      ) : (
        <p className="prose-width mt-3">
          Nothing fits. Try a shorter word or another aisle. Not every product is here: the price checker works for anything with a label.
        </p>
      )}
      {found.length > shown && (
        <button type="button" className="btn btn-plain mt-6" onClick={() => setShown(shown + STEP)}>
          Show {Math.min(STEP, found.length - shown)} more
        </button>
      )}
    </div>
  );
}
