# PDF viewer lifecycle

The PDF loading effect is keyed by the uploaded `ArrayBuffer`, not by callback identity.

The parent callbacks are memoized because changing a callback prop is otherwise enough to restart the loading effect. Cleanup only cancels and destroys the current PDF.js loading task; it does not reset parent state.

The uploaded buffer is cloned before it is passed to PDF.js because the worker may transfer ownership of the supplied buffer.

Zoom is intentionally handled by the separate rendering effect so changing zoom re-renders pages without reopening the PDF document.
