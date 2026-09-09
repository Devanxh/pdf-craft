import { PDFDocument, rgb, type PDFPage } from 'pdf-lib';
import type { DocumentElement, DocumentModel, ShapeElement, TextElement } from '@pdf-craft/document-model';
import { getFont } from './fonts';

const DEFAULT_FONT_SIZE = 12;

type PageElementMap = Map<string, DocumentElement>;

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

function areElementsEqual(left: DocumentElement, right: DocumentElement) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function indexElements(modelPage: DocumentModel['pages'][number]): PageElementMap {
  return new Map(modelPage.elements.map((element) => [element.id, element]));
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

function getChangedTextOperations(
  originalPage: DocumentModel['pages'][number],
  currentPage: DocumentModel['pages'][number],
) {
  const originalElements = indexElements(originalPage);
  const currentElements = indexElements(currentPage);
  const operations: { original?: TextElement; current?: TextElement }[] = [];

  for (const original of originalPage.elements) {
    if (original.type !== 'text') continue;

    const current = currentElements.get(original.id);
    if (!current || current.type !== 'text') {
      operations.push({ original });
      continue;
    }

    if (!areElementsEqual(original, current)) {
      operations.push({ original, current });
    }
  }

  for (const current of currentPage.elements) {
    if (current.type !== 'text') continue;
    if (!originalElements.has(current.id)) operations.push({ current });
  }

  return operations;
}

export type WritePdfOptions = {
  originalPdf: ArrayBuffer | Uint8Array;
  originalModel: DocumentModel;
  currentModel: DocumentModel;
};

/**
 * Applies only document-model changes to the original PDF.
 *
 * Unchanged PDF content is never redrawn. This is important for fidelity:
 * the original PDF's fonts, glyph metrics, colors, images, vectors, and layout
 * stay owned by the original document/rendering engine.
 */
export async function writePdf(options: WritePdfOptions): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(options.originalPdf);

  if (pdf.getPageCount() !== options.originalModel.pages.length || pdf.getPageCount() !== options.currentModel.pages.length) {
    throw new Error('PDF page count does not match the document model.');
  }

  for (const [pageIndex, currentPage] of options.currentModel.pages.entries()) {
    const page = pdf.getPage(pageIndex);
    const originalPage = options.originalModel.pages[pageIndex];
    const operations = getChangedTextOperations(originalPage, currentPage);

    for (const operation of operations) {
      if (operation.original) coverTextElement(page, operation.original);
      if (operation.current) await drawText(pdf, page, operation.current);
    }

    // Shapes are currently editor-created elements. They are only rendered when
    // newly introduced; unchanged original PDF graphics remain untouched.
    const originalElements = indexElements(originalPage);
    for (const element of currentPage.elements) {
      if (element.type !== 'shape' || originalElements.has(element.id)) continue;
      drawShape(page, element);
    }
  }

  return pdf.save();
}

export { hexToRgb };
