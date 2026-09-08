# PDF Craft

A privacy-first, client-side PDF editor built incrementally with React, Vite, and TypeScript.

## Architecture

The original PDF bytes remain the source document. PDF.js is responsible for parsing and rendering. Editing happens against a structured document model rather than converting the PDF into HTML and treating HTML as the canonical representation. A PDF writer will later turn model changes back into a PDF.

```text
PDF bytes
   ↓
PDF parser / PDF.js
   ↓
DocumentModel  ← source of truth
   ↓
Editor UI / DOM overlays
   ↓
DocumentModel
   ↓
PDF writer
   ↓
Edited PDF
```

### Planned packages

- `packages/document-model` — serializable PDF document representation.
- `packages/pdf-parser` — PDF.js integration and extraction.
- `packages/pdf-renderer` — page rendering and virtualization.
- `packages/pdf-writer` — PDF export.
- `packages/editor` — selection, editing, and interaction primitives.
- `packages/geometry` — PDF/view coordinate conversions.
- `packages/history` — undo/redo and commands.

## Development

```bash
pnpm install
pnpm dev
```

## Feature roadmap

1. Foundation
2. PDF viewer
3. Document model
4. Editor interactions
5. PDF export
6. Undo/redo
7. Production UX
8. GitHub Pages deployment

See [`docs/architecture.md`](docs/architecture.md) for the design decisions behind the project.
