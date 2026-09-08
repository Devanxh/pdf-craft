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

## Document model

`@pdf-craft/document-model` owns the editor-neutral representation. It is deliberately serializable and framework-independent.

```text
DocumentModel
 ├── metadata
 └── pages[]
      ├── width / height / rotation
      └── elements[]
           ├── text
           ├── image
           ├── shape
           └── annotation
```

Every element has a stable ID, PDF-space bounds, transform, and opacity. Type-specific data is kept on the element itself so the editor and PDF writer do not need to infer meaning from DOM nodes.

The model is versioned (`version: 1`) from the beginning. Serialized models are validated at the package boundary before being accepted back into the application.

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

The web app is a Vite static build and can be hosted directly on GitHub Pages. Vite is configured with `/pdf-craft/` as the production base path because the repository is deployed as a project site.

## Why Vite + React?

PDF Craft is a browser-first application with no requirement for SSR, server components, API routes, or server-side data fetching. Vite keeps the application model aligned with that architecture while giving us a fast development server and a simple static production bundle.
