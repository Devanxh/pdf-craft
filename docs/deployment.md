# Deployment

## GitHub Pages

The application is built as a static Vite site and uses `/pdf-craft/` as its production base path for the repository project site.

## Vercel

Vercel serves the same Vite application from the domain root, so the Vite base path must be `/` there. The configuration detects the Vercel build environment and selects the correct base automatically.

Vercel should use:

- Framework: Vite
- Install command: `pnpm install`
- Build command: `pnpm build`
- Output directory: `dist`

The repository intentionally does not require a server runtime for the editor itself; PDF processing happens in the browser.
