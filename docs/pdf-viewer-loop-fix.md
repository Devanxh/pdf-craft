# PDF viewer reload-loop fix

The PDF loading effect must not restart when the parent re-renders.

`App` memoizes `onDocumentModelChange`, and `PdfViewer` cleanup only cancels/destroys its own loading task. It does not call the parent callback during cleanup.

This prevents the sequence:

1. PDF loads.
2. Viewer reports a model.
3. Parent state changes and re-renders.
4. Inline callback identity changes.
5. Viewer effect cleans up and starts a new PDF.js worker.
6. The cycle repeats.

Zoom remains in a separate rendering effect, so zoom changes do not reopen the PDF document.
