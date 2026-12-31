/* eslint-disable @next/next/no-img-element -- photos of food come in three sizes already, cut and compressed */
import Image from "next/image";
import { photoUrl, WIDTHS, type Photo as Food } from "@/lib/photos";
import { cn } from "@/lib/utils";

/** A photo of food, 4 by 3. `sizes` says how wide it stands on the page, so that a phone loads the small one. */
export function Photo({ photo, sizes, className, first = false }: { photo: Food; sizes: string; className?: string; first?: boolean }) {
  const look = cn("aspect-4/3 w-full rounded-box bg-wash object-cover", className);
  if (photo.id.startsWith("/")) return <Image src={photo.id} alt={photo.alt} width={1040} height={780} sizes={sizes} preload={first} className={look} />;
  return (
    <img
      src={photoUrl(photo, 520)}
      srcSet={WIDTHS.map((w) => `${photoUrl(photo, w)} ${w}w`).join(", ")}
      sizes={sizes}
      alt={photo.alt}
      width={520}
      height={390}
      loading={first ? "eager" : "lazy"}
      fetchPriority={first ? "high" : undefined}
      decoding="async"
      className={look}
    />
  );
}

/** The package as somebody photographed it at home: whole, not cut. Wherever one stands, a PackCredit stands too. */
export const PackImage = ({ src, name, className, first = false }: { src: string; name: string; className?: string; first?: boolean }) => (
  <img src={src} alt={`${name}, the package`} loading={first ? "eager" : "lazy"} decoding="async" className={className} />
);

/** The name the license of these photos asks for. */
export const PackCredit = ({ className, many = false }: { className?: string; many?: boolean }) => (
  <span className={cn("block text-[0.85rem] text-ink-soft", className)}>
    {many ? "Photos of packages: " : "Photo: "}
    <a href="https://world.openfoodfacts.org/" rel="noopener" className="underline underline-offset-2">
      Open Food Facts
    </a>
    ,{" "}
    <a href="https://creativecommons.org/licenses/by-sa/3.0/" rel="license noopener" className="underline underline-offset-2">
      CC BY-SA 3.0
    </a>
    . {many ? "They" : "It"} may show another size or flavor.
  </span>
);
