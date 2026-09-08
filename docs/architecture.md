# Architecture

## Goals

PDF Craft is a browser-first PDF editor. The core privacy boundary is simple: uploaded PDF bytes are processed locally and are never required to leave the browser.

## Why not PDF → HTML → PDF?

PDF describes positioned drawing operations; HTML is primarily a flow/layout document. A generic conversion round-trip can change fonts, kerning, coordinates, line wrapping, images, tables, and page breaks.

Instead, the application uses an explicit intermediate representation:

```text
PDF → parse → DocumentModel → edit → DocumentModel → write → PDF
```

HTML/DOM is an interaction surface, not the canonical document format.

## Existing text editing strategy

The first export implementation can use a conservative overlay strategy: cover the original text region and draw replacement text at the same PDF coordinates. This avoids pretending that arbitrary PDF content streams are easy to rewrite. A deeper content-stream editor can replace this strategy later.

## Scanned PDFs

Scanned documents are a separate pipeline. Pages are rendered to images, OCR produces text plus bounding boxes, and those boxes become editable overlays. OCR is intentionally not part of the foundation milestone.

## Performance

- Parse and export work should move to Web Workers where practical.
- Large documents should render only the visible pages plus a small buffer.
- Editor state should be immutable and serializable so undo/redo remains predictable.
- Original PDF bytes should be retained without repeatedly re-encoding them.

## Deployment

The web app uses Next.js static export so it can be hosted on GitHub Pages. The repository name is used as the production base path through `NEXT_PUBLIC_BASE_PATH`.
