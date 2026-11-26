# CRAFT LOFT

> **made with curiosity at HUNRUTECH**

CRAFT LOFT is an open-world 3D multiverse sandbox and idle realm built with **React 19**, **TypeScript**, **Three.js**, **Tailwind CSS v4**, and **Vite**. Shape custom dimensions with editable gravity and procedural skymaps, craft modular tools, automate extraction with Molecular Synthesizers and Cosmic Transmuters, brave Void Rifts and Global Aether Storms, and carry blueprints and Dimension Echoes across Lofts.

---

## Prerequisites

- **Node.js** `20.x` or newer
- **Yarn** `1.22.22`

---

## Local Development

Install dependencies and start the Vite development server on port `3000`:

```bash
yarn install
yarn dev
```

Open `http://localhost:3000` in a WebGL2-capable browser.

### Typechecking & Verification

Run the TypeScript compiler check:

```bash
yarn lint
```

---

## Building & Deploying for Web

Build the optimized production bundle into `dist/`:

```bash
yarn build
```

Preview the production bundle locally:

```bash
yarn preview
```

### Static Hosting Deployment

Because `dist/` is a self-contained static bundle (no required database backend), you can deploy `dist/` directly to any static host such as **GitHub Pages**, **Cloudflare Pages**, **Vercel**, **Netlify**, or **Nginx**:

1. Run `yarn build`.
2. Publish the generated `dist/` directory as the site root.
3. Ensure `/assets/...` static files inside `dist/assets/` are served alongside `index.html`.

---

## Desktop Builds (`.exe`, `.deb`, `.AppImage`, `.dmg`)

Desktop packaging is configured using **Electron** (`electron/main.cjs`) and **electron-builder** (`electron-builder.json`).

### Local Desktop Build

1. Install dependencies if you have not already, then build the frontend using relative asset paths (`./`):
   ```bash
   yarn install
   yarn vite build --base=./
   ```
2. Package for your current OS into `release/`:
   - **Linux (`.deb` + `.AppImage`)**:
     ```bash
     yarn electron-builder --config electron-builder.json --linux AppImage deb --publish never
     ```
   - **Windows (`.exe` NSIS installer + portable executable)**:
     ```bash
     yarn electron-builder --config electron-builder.json --win nsis portable --publish never
     ```
   - **macOS (`.dmg`)**:
     ```bash
     yarn electron-builder --config electron-builder.json --mac dmg --publish never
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
