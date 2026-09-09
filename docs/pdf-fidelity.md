# PDF fidelity architecture

PDF Craft treats the original PDF as the visual source of truth.

## Rendering

PDF.js renders the original PDF pages directly to canvas. The editor DOM must not recreate unchanged PDF text or graphics.

The DOM editor layer is interaction-only. It provides selection boxes and a temporary input when a user actively edits a text element. A modified text element may be shown as an overlay after the edit is committed so the pending change is visible.

## Export

The PDF writer loads the original PDF and applies only document-model changes:

- unchanged text: leave the original PDF content untouched
- deleted text: cover the original text region
- moved text: cover the original region and draw the new value
- changed text: cover the original region and draw the new value
- added text: draw the new value
- added shapes: draw the new shape

This is intentionally an incremental overlay strategy. It avoids regenerating untouched PDF content and therefore preserves the original document's fonts, colors, glyph metrics, vectors, images, and layout as much as the underlying PDF allows.

## Known limitation

Replacing or deleting existing text with a white cover can hide graphics behind that text. Full native PDF content-stream editing is a future milestone; it requires parsing and rewriting PDF operators/resources rather than reconstructing the page from HTML or extracted text.
