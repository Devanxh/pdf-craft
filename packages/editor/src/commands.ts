import type { DocumentElement, DocumentModel, TextElement } from '@pdf-craft/document-model';
import { createTextElement } from '@pdf-craft/document-model';

export type ElementPatch = Partial<Pick<DocumentElement, 'bounds' | 'transform' | 'opacity'>> &
  Partial<Pick<TextElement, 'text' | 'style'>>;

function mapElement(
  model: DocumentModel,
  elementId: string,
  updater: (element: DocumentElement) => DocumentElement,
): DocumentModel {
  let changed = false;
  const pages = model.pages.map((page) => {
    const elements = page.elements.map((element) => {
      if (element.id !== elementId) return element;
      changed = true;
      return updater(element);
    });
    return elements === page.elements ? page : { ...page, elements };
  });

  return changed ? { ...model, pages } : model;
}

export function updateElement(
  model: DocumentModel,
  elementId: string,
  patch: ElementPatch,
): DocumentModel {
  return mapElement(model, elementId, (element) => ({ ...element, ...patch } as DocumentElement));
}

export function updateTextElement(
  model: DocumentModel,
  elementId: string,
  text: string,
): DocumentModel {
  return mapElement(model, elementId, (element) => {
    if (element.type !== 'text') return element;
    return { ...element, text };
  });
}

export function addTextElement(
  model: DocumentModel,
  pageId: string,
  options: { text?: string; x?: number; y?: number } = {},
): DocumentModel {
  const page = model.pages.find((candidate) => candidate.id === pageId);
  if (!page) return model;

  const element = createTextElement(
    options.text ?? 'New text',
    options.x ?? 48,
    options.y ?? 48,
    180,
    24,
    { fontSize: 16 },
  );

  return {
    ...model,
    pages: model.pages.map((candidate) =>
      candidate.id === pageId ? { ...candidate, elements: [...candidate.elements, element] } : candidate,
    ),
  };
}

export function removeElement(model: DocumentModel, elementId: string): DocumentModel {
  let changed = false;
  const pages = model.pages.map((page) => {
    const elements = page.elements.filter((element) => element.id !== elementId);
    if (elements.length !== page.elements.length) changed = true;
    return elements.length === page.elements.length ? page : { ...page, elements };
  });
  return changed ? { ...model, pages } : model;
}
