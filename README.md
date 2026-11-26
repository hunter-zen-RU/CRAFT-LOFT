# CRAFT LOFT

> **made with curiosity at HUNRUTECH**

CRAFT LOFT is an open-world 3D multiverse sandbox and idle realm built with **React 19**, **TypeScript**, **Three.js**, **Tailwind CSS v4**, and **Vite**. Shape custom dimensions with editable gravity and procedural skymaps, craft modular tools, automate extraction with Molecular Synthesizers and Cosmic Transmuters, brave Void Rifts and Global Aether Storms, and carry blueprints and Dimension Echoes across Lofts.

---

## Prerequisites

- **Node.js** `20.x` or newer
- **npm** `10.x` or newer

---

## Local Development

Install dependencies and start the Vite development server on port `3000`:

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in a WebGL2-capable browser.

### Typechecking & Verification

Run the TypeScript compiler check:

```bash
npm run lint
```

---

## Building & Deploying for Web

Build the optimized production bundle into `dist/`:

```bash
npm run build
```

Preview the production bundle locally:

```bash
npm run preview
```

### Static Hosting Deployment

Because `dist/` is a self-contained static bundle (no required database backend), you can deploy `dist/` directly to any static host such as **GitHub Pages**, **Cloudflare Pages**, **Vercel**, **Netlify**, or **Nginx**:

1. Run `npm run build`.
2. Publish the generated `dist/` directory as the site root.
3. Ensure `/assets/...` static files inside `dist/assets/` are served alongside `index.html`.

---

## Desktop Builds (`.exe`, `.deb`, `.AppImage`, `.dmg`)

Desktop packaging is configured using **Electron** (`electron/main.cjs`) and **electron-builder** (`electron-builder.json`).

### Local Desktop Build

1. Build the frontend using relative asset paths (`./`):
   ```bash
   npx vite build --base=./
   ```
2. Install Electron and `electron-builder` (if not already installed):
   ```bash
   npm install --no-save electron electron-builder
   ```
3. Package for your current OS into `release/`:
   - **Linux (`.deb` + `.AppImage`)**:
     ```bash
     npx electron-builder --config electron-builder.json --linux AppImage deb --publish never
     ```
   - **Windows (`.exe` NSIS installer + portable executable)**:
     ```bash
     npx electron-builder --config electron-builder.json --win nsis portable --publish never
     ```
   - **macOS (`.dmg`)**:
     ```bash
     npx electron-builder --config electron-builder.json --mac dmg --publish never
     ```

### Automated GitHub Actions Desktop Releases

The repository includes `.github/workflows/desktop-release.yml`, which automatically builds:
- `CRAFT-LOFT-<version>-linux-x64.AppImage`
- `CRAFT-LOFT-<version>-linux-x64.deb`
- `CRAFT-LOFT-<version>-win-x64.exe` (both NSIS setup and portable)
- `CRAFT-LOFT-<version>-mac-<arch>.dmg`

Trigger the workflow in either of two ways:
1. **Manual trigger**: Open **Actions → Build Desktop Installers → Run workflow** in GitHub to download platform artifacts directly from the workflow run.
2. **Tagged release**: Push a semver tag such as `git tag v1.0.0 && git push origin v1.0.0` to build all platforms and automatically attach the installers to a GitHub Release.
