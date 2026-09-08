# Vercel deployment

PDF Craft is a static Vite application. Configure Vercel with the repository root as the project root, `pnpm install` as the install command, `pnpm build` as the build command, and `dist` as the output directory.

Vite uses `/pdf-craft/` on GitHub Pages and `/` on Vercel. The deployment-aware base path avoids broken asset URLs on Vercel while keeping the GitHub Pages project-site path intact.
