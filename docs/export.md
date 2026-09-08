# PDF Export

PDF Craft keeps the uploaded PDF bytes and an editable `DocumentModel` separately.

The first exporter uses an overlay strategy because arbitrary PDF content streams are not equivalent to an HTML layout tree.

```text
original PDF
   │
   ├── page content stays intact
   │
   └── original text regions are covered
              ↓
        current DocumentModel
              ↓
        text + supported shapes
              ↓
          edited PDF
```

## Current limitations

- Text uses PDF standard Helvetica variants rather than preserving arbitrary embedded fonts.
- Images are not exported yet.
- Annotation primitives are not exported yet.
- Text covering uses white rectangles, so edits over colored/image backgrounds may need a future content-aware implementation.
- The exporter requires the current model to have the same page count as the source PDF.
