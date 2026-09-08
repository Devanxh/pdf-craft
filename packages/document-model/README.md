# @pdf-craft/document-model

Framework-independent data model for PDF Craft.

## Responsibilities

- Represent PDF pages and editable elements.
- Keep element geometry in PDF coordinates.
- Provide stable IDs for editor operations and history.
- Serialize and deserialize documents for worker boundaries and persistence.
- Keep the model independent of React, PDF.js, and DOM APIs.

## Non-responsibilities

This package does not render pages, parse PDF bytes, manipulate browser DOM, or write final PDF files. Those concerns belong to the parser, renderer, editor, and writer layers.

## Example

```ts
import { createDocument, createPage, createTextElement } from '@pdf-craft/document-model';

const page = createPage(595, 842);
page.elements.push(createTextElement('Hello PDF', 72, 72, 180, 24));

const document = createDocument([page], { title: 'Example' });
```
