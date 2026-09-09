import { useEffect, useState } from 'react';
import type { RefObject } from 'react';
import type { DocumentElement, DocumentModel, Rect, TextElement } from '@pdf-craft/document-model';
import { updateElement, updateTextElement } from '@pdf-craft/editor';

type PageRect = Rect & { pageNumber: number };

type EditorLayerProps = {
  model: DocumentModel | null;
  originalModel: DocumentModel | null;
  stageRef: RefObject<HTMLDivElement | null>;
  selectedElementId: string | null;
  onSelect: (elementId: string | null) => void;
  onModelChange: (model: DocumentModel) => void;
};

function measurePages(stage: HTMLDivElement, model: DocumentModel): PageRect[] {
  const stageRect = stage.getBoundingClientRect();

  return model.pages.map((page, index) => {
    const shell = stage.querySelector<HTMLElement>(`[data-page-number="${index + 1}"]`);
    const shellRect = shell?.getBoundingClientRect();

    return {
      pageNumber: index + 1,
      x: shellRect ? shellRect.left - stageRect.left : 0,
      y: shellRect ? shellRect.top - stageRect.top : 0,
      width: shellRect?.width ?? page.width,
      height: shellRect?.height ?? page.height,
    };
  });
}

function nextBounds(
  element: DocumentElement,
  scale: number,
  startPointer: { x: number; y: number },
  pointer: { x: number; y: number },
): Rect {
  const deltaX = (pointer.x - startPointer.x) / scale;
  const deltaY = (pointer.y - startPointer.y) / scale;
  return { ...element.bounds, x: element.bounds.x + deltaX, y: element.bounds.y + deltaY };
}

function areEqual(left: DocumentElement, right: DocumentElement): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

function isElementModified(originalModel: DocumentModel | null, pageIndex: number, element: DocumentElement) {
  const original = originalModel?.pages[pageIndex]?.elements.find((candidate) => candidate.id === element.id);
  return !original || !areEqual(original, element);
}

export function EditorLayer({
  model,
  originalModel,
  stageRef,
  selectedElementId,
  onSelect,
  onModelChange,
}: EditorLayerProps) {
  const [pageRects, setPageRects] = useState<PageRect[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !model) {
      setPageRects([]);
      return;
    }

    let frame = 0;
    const refresh = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setPageRects(measurePages(stage, model));
      });
    };

    refresh();

    const resizeObserver = new ResizeObserver(refresh);
    resizeObserver.observe(stage);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
    };
  }, [model, stageRef]);

  useEffect(() => {
    if (editingId && !model?.pages.some((page) => page.elements.some((element) => element.id === editingId))) {
      setEditingId(null);
    }
  }, [editingId, model]);

  if (!model) return null;

  const commitText = (elementId: string) => {
    onModelChange(updateTextElement(model, elementId, draftText));
    setEditingId(null);
  };

  const startEditing = (element: TextElement) => {
    setDraftText(element.text);
    setEditingId(element.id);
    onSelect(element.id);
  };

  return (
    <div
      className="editor-layer"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onSelect(null);
      }}
      aria-label="PDF editing layer"
    >
      {model.pages.map((page, pageIndex) => {
        const pageRect = pageRects.find((rect) => rect.pageNumber === pageIndex + 1);
        if (!pageRect) return null;
        const scale = pageRect.width / page.width;

        return (
          <div
            key={page.id}
            className="editor-page-layer"
            style={{ left: pageRect.x, top: pageRect.y, width: pageRect.width, height: pageRect.height }}
          >
            {page.elements.map((element) => {
              const selected = selectedElementId === element.id;
              const modified = isElementModified(originalModel, pageIndex, element);
              const isEditing = editingId === element.id && element.type === 'text';
              const width = element.bounds.width * scale;
              const height = element.bounds.height * scale;

              return (
                <div
                  key={element.id}
                  className={`editor-element ${selected ? 'is-selected' : ''} ${modified ? 'is-modified' : ''}`}
                  style={{
                    left: element.bounds.x * scale,
                    top: element.bounds.y * scale,
                    width,
                    height,
                    opacity: element.opacity,
                    transform: `rotate(${element.transform.rotation}deg) scale(${element.transform.scaleX}, ${element.transform.scaleY})`,
                    transformOrigin: 'top left',
                  }}
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    onSelect(element.id);
                    if (isEditing) return;

                    const startPointer = { x: event.clientX, y: event.clientY };
                    const onMove = (moveEvent: PointerEvent) => {
                      const bounds = nextBounds(element, scale, startPointer, {
                        x: moveEvent.clientX,
                        y: moveEvent.clientY,
                      });
                      onModelChange(updateElement(model, element.id, { bounds }));
                    };
                    const onUp = () => {
                      window.removeEventListener('pointermove', onMove);
                      window.removeEventListener('pointerup', onUp);
                    };
                    window.addEventListener('pointermove', onMove);
                    window.addEventListener('pointerup', onUp);
                  }}
                  onDoubleClick={(event) => {
                    event.stopPropagation();
                    if (element.type === 'text') startEditing(element);
                  }}
                >
                  {isEditing && element.type === 'text' ? (
                    <input
                      autoFocus
                      className="editor-text-input"
                      value={draftText}
                      onChange={(event) => setDraftText(event.target.value)}
                      onBlur={() => commitText(element.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') commitText(element.id);
                        if (event.key === 'Escape') setEditingId(null);
                      }}
                      style={{
                        fontFamily: element.style.fontFamily,
                        fontSize: element.style.fontSize * scale,
                        fontWeight: element.style.fontWeight,
                        fontStyle: element.style.italic ? 'italic' : 'normal',
                        color: element.style.color,
                        textDecoration: element.style.underline ? 'underline' : 'none',
                        textAlign: element.style.align,
                      }}
                    />
                  ) : modified && element.type === 'text' ? (
                    <span
                      className="editor-text-change-preview"
                      style={{
                        fontFamily: element.style.fontFamily,
                        fontSize: element.style.fontSize * scale,
                        fontWeight: element.style.fontWeight,
                        fontStyle: element.style.italic ? 'italic' : 'normal',
                        color: element.style.color,
                        textDecoration: element.style.underline ? 'underline' : 'none',
                        textAlign: element.style.align,
                      }}
                    >
                      {element.text}
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
