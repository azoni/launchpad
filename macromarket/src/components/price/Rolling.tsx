import { unitPrice } from "@/lib/format";

/**
 * A price whose digits roll to their place, like the counter on an old scale. The ten digits of
 * each wheel come from the stylesheet, so that they are not in the text of the page. Screen readers
 * get the plain number from the text around it.
 */
export function Rolling({ cents = 0, text = unitPrice(cents) }: { cents?: number; text?: string }) {
  return (
    <span aria-hidden="true" className="rolling">
      {[...text].map((c, i, all) =>
        /\d/.test(c) ? (
          // counted from the right, so 98¢ to 1.02 keeps the last digits in their place
          <span key={all.length - i} className="roll" style={{ "--d": c } as React.CSSProperties}>
            <span />
          </span>
        ) : (
          <span key={`${c}${all.length - i}`}>{c}</span>
        ),
      )}
    </span>
  );
}
