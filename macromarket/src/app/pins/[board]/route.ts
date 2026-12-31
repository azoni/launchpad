import { getShop } from "@/lib/catalog/shop";
import { rss } from "@/lib/feed";
import { BOARDS, feedPath, isBoard, pinLink, pinPicture, pinsSoFar, type Board } from "@/lib/pins";

export const dynamic = "force-static";
export const revalidate = 3600;
export const dynamicParams = false;
export const generateStaticParams = () => (Object.keys(BOARDS) as Board[]).map((board) => ({ board: `${board}.xml` }));

/** Pinterest connects here, board by board (Settings, Create Pins in bulk), and posts each new entry once. */
export async function GET(_: Request, { params }: { params: Promise<{ board: string }> }) {
  const board = (await params).board.replace(/\.xml$/, "");
  if (!isBoard(board)) return new Response("Not found", { status: 404 });
  const pins = pinsSoFar(await getShop()).filter((pin) => pin.board === board);
  return rss({
    path: feedPath(board),
    title: BOARDS[board].name,
    home: "/",
    description: BOARDS[board].about,
    entries: pins.map((pin) => ({
      guid: `macromarket-pin-${pin.id}`,
      title: pin.title,
      link: pinLink(pin),
      description: pin.description,
      date: pin.date,
      picture: pinPicture(pin),
    })),
  });
}
