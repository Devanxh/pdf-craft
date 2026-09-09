import type { DocumentElement } from '@pdf-craft/document-model';

function sameBounds(a: DocumentElement, b: DocumentElement) {
  return (
    a.bounds.x === b.bounds.x &&
    a.bounds.y === b.bounds.y &&
    a.bounds.width === b.bounds.width &&
    a.bounds.height === b.bounds.height
  );
}

function sameTransform(a: DocumentElement, b: DocumentElement) {
  return (
    a.transform.rotation === b.transform.rotation &&
    a.transform.scaleX === b.transform.scaleX &&
    a.transform.scaleY === b.transform.scaleY
  );
}

export function areElementsEqual(a: DocumentElement, b: DocumentElement): boolean {
  if (a.type !== b.type) return false;
  if (!sameBounds(a, b) || !sameTransform(a, b) || a.opacity !== b.opacity) return false;

  switch (a.type) {
    case 'text': {
      if (b.type !== 'text') return false;
      return a.text === b.text && JSON.stringify(a.style) === JSON.stringify(b.style);
    }
    case 'image': {
      if (b.type !== 'image') return false;
      return a.src === b.src && a.mimeType === b.mimeType;
    }
    case 'shape': {
      if (b.type !== 'shape') return false;
      return (
        a.shape === b.shape &&
        a.fill === b.fill &&
        a.stroke === b.stroke &&
        a.strokeWidth === b.strokeWidth
      );
    }
    case 'annotation': {
      if (b.type !== 'annotation') return false;
      return a.annotationType === b.annotationType && a.color === b.color;
    }
  }
}

export function changedElementIds(
  originalElements: DocumentElement[],
  currentElements: DocumentElement[],
): Set<string> {
  const originalById = new Map(originalElements.map((element) => [element.id, element]));
  const changed = new Set<string>();

  for (const current of currentElements) {
    const original = originalById.get(current.id);
    if (!original || !areElementsEqual(original, current)) changed.add(current.id);
  }

  return changed;
}

export function deletedElementIds(
  originalElements: DocumentElement[],
  currentElements: DocumentElement[],
): Set<string> {
  const currentIds = new Set(currentElements.map((element) => element.id));
  return new Set(originalElements.filter((element) => !currentIds.has(element.id)).map((element) => element.id));
}
