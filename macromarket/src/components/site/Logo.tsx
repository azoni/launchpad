import { cn } from "@/lib/utils";

/** The colors of the mark: orange above the black rail, white below. Square for icons that a phone cuts to its own shape. */
export function MarkGround({ square = false }: { square?: boolean }) {
  return (
    <>
      <path d={square ? "M0 0H512V336H0Z" : "M96 0H416A96 96 0 0 1 512 96V336H0V96A96 96 0 0 1 96 0Z"} fill="#ffa61a" />
      <path d={square ? "M0 336H512V512H0Z" : "M0 336H512V416A96 96 0 0 1 416 512H96A96 96 0 0 1 0 416Z"} fill="#fff" />
      <rect y="328" width="512" height="22" fill="#000" />
    </>
  );
}

/** The cent sign standing on the rail. */
export function MarkCent() {
  return (
    <>
      <path
        d="M300 238c-9 16-24 25-43 25-31 0-51-24-51-78s20-78 51-78c19 0 34 9 43 25"
        fill="none"
        stroke="#000"
        strokeWidth="50"
      />
      <path d="M257 44V334" stroke="#000" strokeWidth="38" />
    </>
  );
}

export function MarkBars() {
  return (
    <path
      d="M76 392V464M112 392V464M136 392V464M176 392V464M222 392V464M246 392V464M286 392V464M330 392V464M354 392V464M396 392V464M434 392V464"
      stroke="#000"
      strokeWidth="13"
    />
  );
}

/** The mark: a shelf tag with its orange unit-price block, a cent sign and the bar code. */
export function MarkShape() {
  return (
    <>
      <MarkGround />
      <MarkCent />
      <MarkBars />
    </>
  );
}

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden="true">
      <MarkShape />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Mark className="size-10 shrink-0" />
      <span className="font-tag text-[1.75rem] leading-none font-[850]">MacroMarket</span>
    </span>
  );
}
