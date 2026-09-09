# PDF fidelity architecture

PDF.js remains the visual source of truth for imported documents. The DocumentModel describes editable objects and their geometry, but it is not a reconstruction of the original PDF.

## Preview

The PDF is rendered exactly by PDF.js. The editor layer provides hit targets and selection boxes. DOM text is only rendered for newly created or modified text, and becomes an input while editing.

## Export

The writer loads the original PDF and applies changes only to elements whose model representation differs from the original model. Unchanged text, images, vectors, backgrounds, fonts, and other original PDF content are therefore left untouched.

The current writer still uses a white replacement rectangle for changed or deleted text. This is intentionally limited to changed regions; a future native PDF content-stream editor should replace that workaround.
