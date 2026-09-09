# PDF viewer reload loop

The PDF loading effect is keyed by the uploaded PDF data. Parent callbacks are memoized, and viewer cleanup only cancels its own loading task. Zoom is handled by a separate rendering effect.