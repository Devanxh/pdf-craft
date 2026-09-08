import { useCallback, useEffect, useState } from 'react';
import type { DocumentModel } from '@pdf-craft/document-model';
import { PdfViewer } from './pdf/PdfViewer';

const githubUrl = 'https://github.com/Devanxh/pdf-craft';

export default function App() {
  const [pdfData, setPdfData] = useState<ArrayBuffer | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [documentModel, setDocumentModel] = useState<DocumentModel | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const openFile = useCallback((file: File) => {
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        setPdfData(reader.result);
        setFileName(file.name);
        setDocumentModel(null);
      }
    };
    reader.readAsArrayBuffer(file);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === '+' || event.key === '=') setZoom((value) => Math.min(value + 0.1, 3));
      if (event.key === '-') setZoom((value) => Math.max(value - 0.1, 0.5));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const textElementCount = documentModel?.pages.reduce(
    (total, page) => total + page.elements.filter((element) => element.type === 'text').length,
    0,
  ) ?? 0;

  return (
    <main className="app-shell">
      <header className="toolbar">
        <div>
          <p className="eyebrow">PDF Craft</p>
          <strong>{fileName ?? 'PDF Editor'}</strong>
        </div>
        <div className="toolbar-actions">
          <button type="button" onClick={() => setZoom((value) => Math.max(value - 0.1, 0.5))} disabled={!pdfData}>−</button>
          <span>{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => setZoom((value) => Math.min(value + 0.1, 3))} disabled={!pdfData}>+</button>
          <span>{pageCount ? `${pageCount} page${pageCount === 1 ? '' : 's'}` : ''}</span>
          {documentModel && <span>{textElementCount} text objects</span>}
          <a href={githubUrl} target="_blank" rel="noreferrer">Source</a>
        </div>
      </header>

      <section
        className={`upload-zone ${isDragging ? 'is-dragging' : ''}`}
        onDragEnter={(event) => { event.preventDefault(); setIsDragging(true); }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => { event.preventDefault(); setIsDragging(false); }}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          const file = event.dataTransfer.files[0];
          if (file) openFile(file);
        }}
      >
        {!pdfData && (
          <label className="upload-prompt">
            <span>Drop a PDF here</span>
            <span>or choose a file from your device</span>
            <input type="file" accept="application/pdf,.pdf" onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) openFile(file);
            }} />
          </label>
        )}
        <PdfViewer
          data={pdfData}
          zoom={zoom}
          onPageCountChange={setPageCount}
          onDocumentModelChange={setDocumentModel}
        />
      </section>
    </main>
  );
}
