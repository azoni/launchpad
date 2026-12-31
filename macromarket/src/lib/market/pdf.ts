import type { PdfWord } from "./adReport";

/** Every word of a PDF with its place on the page. The PDF reader is loaded only when needed. */
export async function pdfPages(data: Uint8Array): Promise<PdfWord[][]> {
  const { getDocumentProxy } = await import("unpdf");
  const doc = await getDocumentProxy(data);
  const pages: PdfWord[][] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const content = await (await doc.getPage(n)).getTextContent();
    const words: PdfWord[] = [];
    for (const item of content.items) {
      if ("str" in item && item.str.trim()) {
        words.push({ x: item.transform[4], y: item.transform[5], text: item.str });
      }
    }
    pages.push(words);
  }
  return pages;
}
