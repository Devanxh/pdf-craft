import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { DocumentModel, ShapeElement, TextElement } from '@pdf-craft/document-model';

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

function drawText(page: PDFPage, font: PDFFont, element: TextElement) {
  const { bounds, style } = element;
  const fontSize = style.fontSize || DEFAULT_FONT_SIZE;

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
  const font = await pdf.embedFont(StandardFonts.Helvetica);

  options.originalModel.pages.forEach((originalPage, pageIndex) => {
    const page = pdf.getPage(pageIndex);

    originalPage.elements.forEach((element) => {
      if (element.type === 'text') coverTextElement(page, element);
    });
  });

  options.currentModel.pages.forEach((modelPage, pageIndex) => {
    const page = pdf.getPage(pageIndex);

    modelPage.elements.forEach((element) => {
      switch (element.type) {
        case 'text':
          drawText(page, font, element);
          break;
        case 'shape':
          drawShape(page, element);
          break;
        case 'image':
        case 'annotation':
          break;
      }
    });
  });

  return pdf.save();
}

export { hexToRgb };
