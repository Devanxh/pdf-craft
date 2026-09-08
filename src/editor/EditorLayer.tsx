import { useEffect, useState } from 'react';
import type { DocumentElement, DocumentModel, Rect, TextElement } from '@pdf-craft/document-model';
import { updateElement, updateTextElement } from '@pdf-craft/editor';

type PageRect = Rect & { pageNumber: number };

type EditorLayerProps = {
  model: DocumentModel | null;
  stageRef: React.RefObject<HTMLDivElement | null>;
  selectedElementId: string | null;
  onSelect: (elementId: string | null) => void;
  onModelChange: (model: DocumentModel) => void;
};

function measurePages(stage: HTMLDivElement, model: DocumentModel): PageRect[] {
  return model.pages.map((page, index) => {
    const shell = stage.querySelector<HTMLElement>(`[data-page-number="${index + 1}"]`);
    const stageRect = stage.getBoundingClientRect();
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

function updateBoundsFromPointer(
  element: DocumentElement,
  pageRect: PageRect,
  pointerX: number,
  pointerY: number,
  origin: { x: number; y: number },
): Rect {
  const scaleX = pageRect.width / Math.max(pageRect.width, 1);
  const deltaX = (pointerX - origin.x) / Math.max(scaleX, 0.0001);
  const deltaY = (pointerY - origin.y) / Math.max(pageRect.height / Math.max(pageRect.height, 1), 0.0001);
  return { ...element.bounds, x: element.bounds.x + deltaX, y: element.bounds.y + deltaY };
}

export function EditorLayer({
  model,
  stageRef,
  selectedElementId,
  onSelect,
  onModelChange,
}: EditorLayerProps) {
  const [pageRects, setPageRects] = useState<PageRect[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');

  useEffect(() => {
    if (!stageRef.current || !model) {
      setPageRects([]);
      return;
    }

    const stage = stageRef.current;
    const refresh = () => setPageRects(measurePages(stage, model));
    refresh();

    const observer = new MutationObserver(refresh);
    observer.observe(stage, { childList: true, subtree: true });
    const resizeObserver = new ResizeObserver(refresh);
    resizeObserver.observe(stage);

    return () => {
      observer.disconnect();
      resizeObserver.disconnect();
    };
  }, [model, stageRef]);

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
              const isEditing = editingId === element.id && element.type === 'text';
              const width = element.bounds.width * scale;
              const height = element.bounds.height * scale;

              return (
                <div
                  key={element.id}
                  className={`editor-element ${selected ? 'is-selected' : ''}`}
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

                    if (isEditing || element.type === 'text') return;

                    const startX = event.clientX;
                    const startY = event.clientY;
                    const original = element.bounds;
                    const onMove = (moveEvent: PointerEvent) => {
                      const nextBounds = updateBoundsFromPointer(
                        element,
                        pageRect,
                        moveEvent.clientX,
                        moveEvent.clientY,
                        { x: startX, y: startY },
                      );
                      onModelChange(updateElement(model, element.id, { bounds: nextBounds }));
                    };
                    const onUp = () => {
                      window.removeEventListener('pointermove', onMove);
                      window.removeEventListener('pointerup', onUp);
                    };
                    window.addEventListener('pointermove', onMove);
                    window.addEventListener('pointerup', onUp);
                    void original;
                  }}
                  onDoubleClick={() => {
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
                  ) : (
                    <span
                      className="editor-text-preview"
                      style={
                        element.type === 'text'
                          ? {
                              fontFamily: element.style.fontFamily,
                              fontSize: element.style.fontSize * scale,
                              fontWeight: element.style.fontWeight,
                              fontStyle: element.style.italic ? 'italic' : 'normal',
                              color: element.style.color,
                              textDecoration: element.style.underline ? 'underline' : 'none',
                              textAlign: element.style.align,
                            }
                          : undefined
                      }
                    >
                      {element.type === 'text' ? element.text : ''}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
