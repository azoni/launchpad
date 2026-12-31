import { getShop } from "@/lib/catalog/shop";
import { llmsTxt, textFile } from "@/lib/llms";

export const dynamic = "force-static";
export const revalidate = 3600;

export const GET = async () => textFile(llmsTxt(await getShop()));
