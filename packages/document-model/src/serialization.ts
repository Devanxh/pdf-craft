import type { DocumentModel } from './types';

export const DOCUMENT_MODEL_VERSION = 1;

export function serializeDocument(document: DocumentModel): string {
  return JSON.stringify(document);
}

export function deserializeDocument(serialized: string): DocumentModel {
  const value: unknown = JSON.parse(serialized);

  if (!isDocumentModel(value)) {
    throw new Error('Invalid PDF Craft document model.');
  }

  return value;
}

export function cloneDocument(document: DocumentModel): DocumentModel {
  return deserializeDocument(serializeDocument(document));
}

function isDocumentModel(value: unknown): value is DocumentModel {
  if (!value || typeof value !== 'object') return false;

  const candidate = value as Partial<DocumentModel>;

  return (
    candidate.version === DOCUMENT_MODEL_VERSION &&
    typeof candidate.id === 'string' &&
    !!candidate.metadata &&
    typeof candidate.metadata === 'object' &&
    Array.isArray(candidate.pages)
  );
}
