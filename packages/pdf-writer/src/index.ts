import { PDFDocument, rgb, type PDFPage } from 'pdf-lib';
import type { DocumentModel, ShapeElement, TextElement } from '@pdf-craft/document-model';
import { changedElementIds, deletedElementIds, areElementsEqual } from '@pdf-craft/editor';
import { getFont } from './fonts';

const DEFAULT_FONT_SIZE = 12;

function hexToRgb(value: string) {
  const hex = value.replace('#', '');
  const normalized = hex.length === 3 ? hex.split('').map((part) => part + part).join('') : hex;
  const number = Number.parseInt(normalized || '000000', 16);

  return rgb(
    ((number >> 16) & 0xff) / 255,
    ((number >> 8) & 0xff) / 255,
    (number & 0xff) / 255,
  );
}

function toPdfY(pageHeight: number, y: number, height: number) {
  return pageHeight - y - height;
}

async function drawText(pdf: PDFDocument, page: PDFPage, element: TextElement) {
  const { bounds, style } = element;
  const fontSize = style.fontSize || DEFAULT_FONT_SIZE;
  const font = await getFont(pdf, style);

  page.drawText(element.text, {
    x: bounds.x,
    y: toPdfY(page.getHeight(), bounds.y, fontSize),
    size: fontSize,
    color: hexToRgb(style.color),
    opacity: element.opacity,
    font,
    maxWidth: Math.max(bounds.width, fontSize),
    lineHeight: fontSize * 1.2,
  });
}

function drawShape(page: PDFPage, element: ShapeElement) {
  const { bounds } = element;
  const y = toPdfY(page.getHeight(), bounds.y, bounds.height);
  const opacity = element.opacity;

  if (element.shape === 'rectangle') {
    page.drawRectangle({
      x: bounds.x,
      y,
      width: bounds.width,
      height: bounds.height,
      color: element.fill ? hexToRgb(element.fill) : undefined,
      borderColor: hexToRgb(element.stroke),
      borderWidth: element.strokeWidth,
      opacity,
      borderOpacity: opacity,
    });
  }
}

function coverTextElement(page: PDFPage, element: TextElement) {
  page.drawRectangle({
    x: element.bounds.x,
    y: toPdfY(page.getHeight(), element.bounds.y, element.bounds.height),
    width: element.bounds.width,
    height: element.bounds.height,
    color: rgb(1, 1, 1),
  });
}

export type WritePdfOptions = {
  originalPdf: ArrayBuffer | Uint8Array;
  originalModel: DocumentModel;
  currentModel: DocumentModel;
};

export async function writePdf(options: WritePdfOptions): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(options.originalPdf);

  if (
    pdf.getPageCount() !== options.originalModel.pages.length ||
    pdf.getPageCount() !== options.currentModel.pages.length
  ) {
    throw new Error('PDF page count does not match the document model.');
  }

  options.originalModel.pages.forEach((originalPage, pageIndex) => {
    const page = pdf.getPage(pageIndex);
    const currentPage = options.currentModel.pages[pageIndex];
    const changedIds = changedElementIds(originalPage.elements, currentPage.elements);
    const deletedIds = deletedElementIds(originalPage.elements, currentPage.elements);
    const currentById = new Map(currentPage.elements.map((element) => [element.id, element]));

    for (const originalElement of originalPage.elements) {
      const currentElement = currentById.get(originalElement.id);
      const changed = changedIds.has(originalElement.id) || deletedIds.has(originalElement.id);

      if (changed && originalElement.type === 'text') {
        coverTextElement(page, originalElement);
      }

      if (changed && currentElement && originalElement.type === 'text' && currentElement.type === 'text') {
        // The changed element is drawn below in the current-page pass.
        // Keeping this condition explicit makes it clear that unchanged text is never redrawn.
      }
    }
  });

  for (const [pageIndex, modelPage] of options.currentModel.pages.entries()) {
    const originalPage = options.originalModel.pages[pageIndex];
    const originalById = new Map(originalPage.elements.map((element) => [element.id, element]));
    const page = pdf.getPage(pageIndex);

    for (const element of modelPage.elements) {
      const original = originalById.get(element.id);
      const changed = !original || !areElementsEqual(original, element);

      if (!changed) continue;

      switch (element.type) {
        case 'text':
          await drawText(pdf, page, element);
          break;
        case 'shape':
          drawShape(page, element);
          break;
        case 'image':
        case 'annotation':
          // Images and annotations are deferred to later milestones.
          break;
      }
    }
  }

  return pdf.save();
}

export { hexToRgb };
