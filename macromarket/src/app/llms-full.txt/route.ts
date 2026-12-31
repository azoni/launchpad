import { getShop } from "@/lib/catalog/shop";
import { llmsFullTxt, textFile } from "@/lib/llms";

export const dynamic = "force-static";
export const revalidate = 3600;

export const GET = async () => textFile(llmsFullTxt(await getShop()));
