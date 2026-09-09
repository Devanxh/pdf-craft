import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  createDocument,
  createPage,
  createTextElement,
  type DocumentModel,
} from '@pdf-craft/document-model';

type PdfTextItem = {
  str: string;
  transform: number[];
  width: number;
  height: number;
};

function isTextItem(item: unknown): item is PdfTextItem {
  if (!item || typeof item !== 'object') return false;

  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.str === 'string' &&
    Array.isArray(candidate.transform) &&
    candidate.transform.every((value) => typeof value === 'number') &&
    typeof candidate.width === 'number' &&
    typeof candidate.height === 'number'
  );
}

function getTextBounds(item: PdfTextItem, pageHeight: number) {
  const [, b, , d, x, y] = item.transform;
  const height = Math.max(Math.abs(item.height), Math.hypot(b ?? 0, d ?? 0), 1);
  const width = Math.max(item.width, 1);

  return {
    x,
    y: pageHeight - y - height,
    width,
    height,
  };
}

export async function parsePdfDocument(pdf: PDFDocumentProxy): Promise<DocumentModel> {
  const metadata = await pdf.getMetadata();
  const info = metadata.info as Record<string, unknown> | undefined;

  const document = createDocument([], {
    title: typeof info?.Title === 'string' ? info.Title : undefined,
    author: typeof info?.Author === 'string' ? info.Author : undefined,
    subject: typeof info?.Subject === 'string' ? info.Subject : undefined,
    creator: typeof info?.Creator === 'string' ? info.Creator : undefined,
  });

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 1, rotation: 0 });
    const modelPage = createPage(viewport.width, viewport.height);
    const textContent = await page.getTextContent();

    for (const item of textContent.items) {
      if (!isTextItem(item) || !item.str) continue;

      const bounds = getTextBounds(item, viewport.height);
      modelPage.elements.push(
        createTextElement(item.str, bounds.x, bounds.y, bounds.width, bounds.height, {
          fontSize: bounds.height,
        }),
      );
    }

    document.pages.push(modelPage);
  }

  return document;
}
