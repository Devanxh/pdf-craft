# Editor layer

The editor is deliberately separated from PDF.js. PDF.js renders the original page into a canvas; `EditorLayer` renders model elements as interactive DOM overlays on top of those page canvases.

## Responsibilities

- Selection state lives in the web app.
- Model mutations live in `@pdf-craft/editor`.
- `EditorLayer` maps PDF-space coordinates to the rendered page size.
- Text elements can be double-clicked for inline editing.
- Selected elements can be dragged without changing the underlying PDF bytes.
- New text is created through the model factory and is not written to the PDF until the exporter is introduced.

## Coordinate system

The `DocumentModel` stores page-space coordinates in PDF points. The overlay computes a single page scale from the rendered page width and converts model bounds to CSS pixels.

This keeps zooming as a rendering concern rather than mutating the document model.

## Deliberate limitation

This milestone does not attempt to rewrite PDF content streams. Existing text is visually represented by the editor overlay and model changes remain separate from the original PDF. PDF export will reconcile the two in a later milestone.
