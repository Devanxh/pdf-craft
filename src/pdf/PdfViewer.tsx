import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import type { DocumentModel } from '@pdf-craft/document-model';
import { parsePdfDocument } from '@pdf-craft/pdf-parser';
import { pdfjsLib } from './pdfjs';

type PdfViewerProps = {
  data: ArrayBuffer | null;
  zoom: number;
  onPageCountChange?: (count: number) => void;
  onDocumentModelChange?: (model: DocumentModel | null) => void;
};

export function PdfViewer({ data, zoom, onPageCountChange, onDocumentModelChange }: PdfViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [document, setDocument] = useState<PDFDocumentProxy | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [parsing, setParsing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: ReturnType<typeof pdfjsLib.getDocument> | undefined;

    if (!data) {
      setDocument(null);
      setError(null);
      setParseError(null);
      setLoading(false);
      setParsing(false);
      onPageCountChange?.(0);
      return;
    }

    setDocument(null);
    setLoading(true);
    setError(null);
    setParseError(null);
    setParsing(true);

    // PDF.js may transfer the supplied ArrayBuffer to its worker. Clone the
    // application-owned buffer so it remains valid for export and future reads.
    const pdfData = new Uint8Array(data.slice(0));
    loadingTask = pdfjsLib.getDocument({ data: pdfData });

    loadingTask.promise
      .then(async (loadedDocument) => {
        if (cancelled) {
          void loadedDocument.destroy();
          return;
        }

        setDocument(loadedDocument);
        setLoading(false);
        onPageCountChange?.(loadedDocument.numPages);

        try {
          const model = await parsePdfDocument(loadedDocument);
          if (!cancelled) onDocumentModelChange?.(model);
        } catch (reason: unknown) {
          if (!cancelled) {
            setParseError(
              reason instanceof Error
                ? `Could not extract editable text: ${reason.message}`
                : 'Could not extract editable text.',
            );
          }
        } finally {
          if (!cancelled) setParsing(false);
        }
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setError(reason instanceof Error ? reason.message : 'Unable to open this PDF.');
          setLoading(false);
          setParsing(false);
        }
      });

    return () => {
      cancelled = true;
      void loadingTask?.destroy();
    };
  }, [data, onDocumentModelChange, onPageCountChange]);

  useEffect(() => {
    if (!document || !containerRef.current || loading) return;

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
      try {
        for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
          if (cancelled) return;
          await renderPage(pageNumber);
        }
      } catch (reason: unknown) {
        if (!cancelled) {
          setError(reason instanceof Error ? reason.message : 'Unable to render this PDF.');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [document, zoom, loading]);

  if (!data) {
    return <div className="viewer-empty">Upload a PDF to start editing.</div>;
  }

  if (error) {
    return <div className="viewer-error">{error}</div>;
  }

  return (
    <>
      {loading && <div className="viewer-status">Loading PDF…</div>}
      {parsing && !loading && <div className="viewer-status">Extracting editable text…</div>}
      {parseError && <div className="viewer-warning">{parseError}</div>}
      <div ref={containerRef} className="pdf-viewer" aria-label="PDF pages" />
    </>
  );
}
