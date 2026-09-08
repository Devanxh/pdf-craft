# @pdf-craft/pdf-writer

Converts the current `DocumentModel` into an edited PDF by loading the original PDF and applying a conservative overlay.

## Export strategy

1. Load the original PDF with `pdf-lib`.
2. Cover the original text element bounds with white rectangles.
3. Draw the current text elements at their current PDF-space coordinates.
4. Draw supported shapes.
5. Return the updated PDF bytes.

This preserves the original page canvas for non-text content while allowing text moves, replacements, deletions, and additions.

Images and PDF annotation primitives are intentionally deferred. The white-cover approach is also intentionally conservative: PDFs with text over non-white backgrounds may need a future content-stream or background-aware replacement engine.
