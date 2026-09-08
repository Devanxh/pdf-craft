# Vercel deployment

PDF Craft is a Vite client-side application with npm workspaces.

Vercel should use the repository root as the project root.

- Framework: Vite
- Install command: `npm install`
- Build command: `npm run build`
- Output directory: `dist`
- Node.js: `20.x` or newer

The repository intentionally does not pin pnpm. This avoids pnpm registry-fetch failures such as `ERR_INVALID_THIS` / `ERR_PNPM_META_FETCH_FAIL` during Vercel dependency installation.
