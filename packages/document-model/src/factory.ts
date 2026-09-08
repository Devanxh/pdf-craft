import type {
  DocumentModel,
  ID,
  PageModel,
  TextElement,
  TextStyle,
} from './types';

export function createId(prefix: string): ID {
  return `${prefix}-${crypto.randomUUID()}`;
}

export function createTextStyle(overrides: Partial<TextStyle> = {}): TextStyle {
  return {
    fontFamily: 'Helvetica',
    fontSize: 12,
    fontWeight: 400,
    italic: false,
    underline: false,
    color: '#000000',
    align: 'left',
    ...overrides,
  };
}

export function createPage(width: number, height: number, id = createId('page')): PageModel {
  return {
    id,
    width,
    height,
    rotation: 0,
    elements: [],
  };
}

export function createTextElement(
  text: string,
  x: number,
  y: number,
  width: number,
  height: number,
  style: Partial<TextStyle> = {},
): TextElement {
  return {
    id: createId('text'),
    type: 'text',
    text,
    bounds: { x, y, width, height },
    transform: { rotation: 0, scaleX: 1, scaleY: 1 },
    opacity: 1,
    style: createTextStyle(style),
  };
}

export function createDocument(
  pages: PageModel[] = [],
  metadata: DocumentModel['metadata'] = {},
  id = createId('document'),
): DocumentModel {
  return {
    version: 1,
    id,
    metadata,
    pages,
  };
}
