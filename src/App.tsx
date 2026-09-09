import { useCallback, useEffect, useRef, useState } from 'react';
import type { DocumentModel } from '@pdf-craft/document-model';
import { addTextElement, removeElement } from '@pdf-craft/editor';
import { writePdf } from '@pdf-craft/pdf-writer';
import { EditorLayer } from './editor/EditorLayer';
import { PdfViewer } from './pdf/PdfViewer';

const githubUrl = 'https://github.com/Devanxh/pdf-craft';

export default function App() {
  const [pdfData, setPdfData] = useState<ArrayBuffer | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [documentModel, setDocumentModel] = useState<DocumentModel | null>(null);
  const [originalModel, setOriginalModel] = useState<DocumentModel | null>(null);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  const exportPdf = useCallback(async () => {
    if (!pdfData || !documentModel || !originalModel || isExporting) return;

    setIsExporting(true);
    try {
      const bytes = await writePdf({
        originalPdf: pdfData,
        originalModel,
        currentModel: documentModel,
      });
      const blobBytes = Uint8Array.from(bytes);
      const blob = new Blob([blobBytes.buffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = window.document.createElement('a');
      link.href = url;
      link.download = `${fileName?.replace(/\.pdf$/i, '') ?? 'pdf-craft'}-edited.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : 'Unable to export PDF.';
      window.alert(message);
    } finally {
      setIsExporting(false);
    }
  }, [documentModel, fileName, isExporting, originalModel, pdfData]);

  const openFile = useCallback((file: File) => {
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        setPdfData(reader.result);
        setFileName(file.name);
        setDocumentModel(null);
        setOriginalModel(null);
        setSelectedElementId(null);
      }
    };
    reader.readAsArrayBuffer(file);
  }, []);

  const handleDocumentModelChange = useCallback((model: DocumentModel | null) => {
    setDocumentModel(model);
    setOriginalModel((current) => (model ? current ?? model : null));
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (event.key === '+' || event.key === '=') setZoom((value) => Math.min(value + 0.1, 3));
      if (event.key === '-') setZoom((value) => Math.max(value - 0.1, 0.5));
      if (event.key === 'Delete' || event.key === 'Backspace') {
        setDocumentModel((model) => (model && selectedElementId ? removeElement(model, selectedElementId) : model));
        setSelectedElementId(null);
      }
      if ((event.metaKey || event.ctrlKey) && event.key === 's') {
        event.preventDefault();
        void exportPdf();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exportPdf, selectedElementId]);

  const textElementCount = documentModel?.pages.reduce(
    (total, page) => total + page.elements.filter((element) => element.type === 'text').length,
    0,
  ) ?? 0;

  const addText = () => {
    if (!documentModel?.pages[0]) return;
    const next = addTextElement(documentModel, documentModel.pages[0].id);
    const added = next.pages[0].elements[next.pages[0].elements.length - 1];
    setDocumentModel(next);
    setSelectedElementId(added.id);
  };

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
          <button type="button" onClick={addText} disabled={!documentModel}>Add text</button>
          <button type="button" onClick={() => void exportPdf()} disabled={!documentModel || !originalModel || isExporting}>
            {isExporting ? 'Exporting…' : 'Export PDF'}
          </button>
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
        <div className="editor-stage" ref={stageRef}>
          <PdfViewer
            data={pdfData}
            zoom={zoom}
            onPageCountChange={setPageCount}
            onDocumentModelChange={handleDocumentModelChange}
          />
          <EditorLayer
            model={documentModel}
            originalModel={originalModel}
            stageRef={stageRef}
            selectedElementId={selectedElementId}
            onSelect={setSelectedElementId}
            onModelChange={setDocumentModel}
          />
        </div>
      </section>
    </main>
  );
}
