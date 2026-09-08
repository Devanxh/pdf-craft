import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import { pdfjsLib } from './pdfjs';

type PdfViewerProps = {
  data: ArrayBuffer | null;
  zoom: number;
  onPageCountChange?: (count: number) => void;
};

export function PdfViewer({ data, zoom, onPageCountChange }: PdfViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [document, setDocument] = useState<PDFDocumentProxy | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: ReturnType<typeof pdfjsLib.getDocument> | undefined;

    if (!data) {
      setDocument(null);
      setError(null);
      onPageCountChange?.(0);
      return;
    }

    setLoading(true);
    setError(null);

    loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(data) });
    loadingTask.promise
      .then((loadedDocument) => {
        if (cancelled) {
          void loadedDocument.destroy();
          return;
        }
        setDocument(loadedDocument);
        onPageCountChange?.(loadedDocument.numPages);
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setError(reason instanceof Error ? reason.message : 'Unable to open this PDF.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      void loadingTask?.destroy();
    };
  }, [data, onPageCountChange]);

  useEffect(() => {
    if (!document || !containerRef.current) return;

    const container = containerRef.current;
    container.replaceChildren();
    let cancelled = false;

    const renderPage = async (pageNumber: number) => {
      const page: PDFPageProxy = await document.getPage(pageNumber);
      if (cancelled) return;

      const viewport = page.getViewport({ scale: zoom });
      const canvas = window.document.createElement('canvas');
      const context = canvas.getContext('2d');
      if (!context) return;

      const outputScale = window.devicePixelRatio || 1;
      canvas.width = Math.floor(viewport.width * outputScale);
      canvas.height = Math.floor(viewport.height * outputScale);
      canvas.style.width = `${viewport.width}px`;
      canvas.style.height = `${viewport.height}px`;
      canvas.className = 'pdf-page-canvas';

      const pageShell = window.document.createElement('div');
      pageShell.className = 'pdf-page-shell';
      pageShell.dataset.pageNumber = String(pageNumber);
      pageShell.appendChild(canvas);
      container.appendChild(pageShell);

      await page.render({
        canvas,
        canvasContext: context,
        viewport,
        transform: outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined,
      }).promise;
    };

    void (async () => {
      for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
        if (cancelled) return;
        await renderPage(pageNumber);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [document, zoom]);

  if (!data) {
    return <div className="viewer-empty">Upload a PDF to start editing.</div>;
  }

  if (loading) {
    return <div className="viewer-status">Loading PDF…</div>;
  }

  if (error) {
    return <div className="viewer-error">{error}</div>;
  }

  return <div ref={containerRef} className="pdf-viewer" aria-label="PDF pages" />;
}
