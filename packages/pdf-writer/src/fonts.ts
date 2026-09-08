import { StandardFonts, type PDFDocument, type PDFFont } from 'pdf-lib';
import type { TextStyle } from '@pdf-craft/document-model';

export async function getFont(document: PDFDocument, style: TextStyle): Promise<PDFFont> {
  if (style.italic && style.fontWeight >= 700) {
    return document.embedFont(StandardFonts.HelveticaBoldOblique);
  }

  if (style.italic) {
    return document.embedFont(StandardFonts.HelveticaOblique);
  }

  if (style.fontWeight >= 700) {
    return document.embedFont(StandardFonts.HelveticaBold);
  }

  return document.embedFont(StandardFonts.Helvetica);
}
