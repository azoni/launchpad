import { Crumbs } from "./Crumbs";

/** A page that is only text: privacy, terms, disclosure. */
export function Plain({ title, path, lead, parts }: { title: string; path: string; lead: React.ReactNode; parts: { title: string; text: React.ReactNode }[] }) {
  return (
    <div className="wrap">
      <Crumbs trail={[{ name: title, path }]} />
      <h1 className="mt-2 text-title">{title}</h1>
      <div className="prose-width mt-4 text-[1.15rem]">{lead}</div>
      <div className="mt-10 max-w-4xl border-t-2 border-black">
        {parts.map((p) => (
          <section key={p.title} className="grid gap-x-10 gap-y-2 border-b-[1.5px] border-black py-5 md:grid-cols-[1fr_2.2fr]">
            <h2 className="text-sub">{p.title}</h2>
            <div className="grid gap-3">{p.text}</div>
          </section>
        ))}
      </div>
    </div>
  );
}
