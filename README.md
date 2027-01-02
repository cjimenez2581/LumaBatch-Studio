# LumaBatch Studio

[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-E5A93B.svg)](https://cjimenez2581.github.io/LumaBatch-Studio/)

![LumaBatch Studio](public/og-image.png)

A privacy-first, Lightroom- and Capture One-inspired dark-room batch photo editor running **100% locally in the browser** (zero cloud uploads). It pairs a GPU-accelerated **WebGL** real-time preview engine (60–120 FPS) with a parallel **Web Worker** pool, private local session persistence in **IndexedDB**, automatic browser language detection (**English / Spanish**), **72 calibrated presets across 9 collapsible categories (8 per category)**, and full-resolution batch export to `.ZIP` or a local folder.

---

## System Architecture

![LumaBatch Studio Architecture](src/assets/images/lumabatch_architecture_72_1798565029703.jpg)

The application is structured into four decoupled client-side layers that run entirely on the user's device:

1. **Workspace UI (`React 19` · `TypeScript` · `Tailwind CSS v4` · `Automatic i18n`)**
   - **Automatic Language Detection (`src/i18n/`)**: Zero hardcoded UI labels. Automatically detects the user's browser language (`navigator.languages` / `navigator.language`, listening to `languagechange` events) with full English (`en`) and Spanish (`es`) dictionaries, syncs `<html lang>` and `document.title`, and provides a compact `EN`/`ES` switcher in the top bar.
   - **Preset Catalog**: Instant search, compact category dropdown with preset counts, and collapsible accordions that start collapsed by default (automatically expanding the category containing the active preset).
   - **Interactive Viewer & Crop Mode**: Split-screen **Before / After** comparator, *Edited* and *Original* modes, hold-to-compare *View Original* toggle, zoom, pan, drag-and-drop import zone, and a non-destructive interactive **Crop Mode** (shortcut `R`) with 8 corner/edge handles, composition grids (*Rule of Thirds*, *Golden Ratio*, *Diagonal*), and real-time cropped output pixel dimensions.
   - **Darkroom Adjustment Panel**: Live RGB + Luminance histogram, global preset intensity slider (0–100%), **Crop & Transform** controls (13 aspect ratios including custom `W:H`, aspect lock, orientation swap, ±90° rotation, H/V mirror flips, `-45°..+45°` straighten with automatic zero-black-corner clamping), interactive Tone Curve editor (monotone cubic spline), 8-band HSL Color Mixer, Split Toning, analog Film Grain, and optical Vignette.
   - **Filmstrip**: Multi-select controls, filters (*All / Applied / Pending*), optional **Include crop** toggle when batch-syncing, cropped thumbnail indicator, and a two-step **Clear session** control.

2. **Hybrid GPU + Parallel Processing Engine**
   - **WebGL GPU Shader Engine (`src/engine/webglRenderer.ts`)**: Runs all 10 stages of the deterministic color pipeline directly on the GPU in `< 2 ms` for zero-lag response while dragging sliders, curves, or HSL controls, with automatic fallback to Canvas 2D.
   - **Web Worker Pool (`src/engine/workerPool.ts` & `src/workers/imageProcessor.worker.ts`)**: 2–4 parallel worker threads using `Transferable` buffers and job coalescing to compute live RGB histograms, generate per-photo cached preset thumbnails (`photoId`), and render full-resolution exports via `OffscreenCanvas`.

3. **Private Local Persistence (`Zero Server Upload`)**
   - **IndexedDB (`lumabatch_studio_db`, `src/utils/sessionDb.ts`)**:
     - `blobs`: Original image binaries written once on import.
     - `photos`: Edit recipes, ordering, selection state, and status synced with a 300 ms debounce plus immediate flush on tab hide/unload (`pagehide` / `visibilitychange`).
     - `meta`: Active photo, selected category, and export configuration.
   - **`localStorage`**: Stores custom **My Presets** recipes (with JSON import/export) and optional manual language override.

4. **Batch Export Engine (`src/utils/exportBatch.ts`)**
   - Parallel full-resolution export applying exact non-destructive geometry (rotation, flips, straighten, and crop extraction) before scaling (`Original`, `75%`, `50%`, `2048px`, `1080px`) and 10-stage color grading in **JPEG**, **PNG**, or **WebP**, with quality control, filename prefix, live progress bar, and instant cancellation.
   - Supports packaging into a **`.ZIP`** archive (`JSZip`) or saving directly to a local directory via the **File System Access API** (with automatic fallback to `.ZIP` in unsupported browsers).

---

## Deterministic 10-Stage Color Pipeline

Both the WebGL GPU shader and the CPU Web Worker engine implement the exact same 10-stage mathematical pipeline (`src/engine/colorPipeline.ts` and `src/engine/webglRenderer.ts`):

1. **White Balance** (Temperature & Tint)
2. **Dehaze** (Atmospheric haze and underwater backscatter removal)
3. **Exposure, Tone & Contrast** (Exposure, Contrast, Highlights, Shadows, Whites, Blacks)
4. **Clarity** (Local midtone contrast via separable box blur)
5. **B&W Channel Mixer** (R/G/B luminance weights) or **8-Band HSL Mixer** (Red, Orange, Yellow, Green, Cyan, Blue, Purple, Magenta)
6. **Vibrance & Saturation**
7. **Tone Curve** (256-entry LUT generated via Fritsch–Carlson monotone cubic spline interpolation)
8. **Split Toning** (Independent hue and saturation for highlights and shadows)
9. **Optical Radial Vignette** (Amount, midpoint, and feather)
10. **Procedural Analog Film Grain** (Amount, size, and roughness)

---

## Preset Catalog (72 Presets · 9 Categories · 8 per Category)

| Category | Included Presets (8 per category) |
| :--- | :--- |
| **Underwater Photography** | Shallow Reef · Deep Blue / Dive · Sunray & Light · Coral Pop · Abyssal Monochrome · Tropical Lagoon · Kelp Forest · Sunken Wreck |
| **Boudoir & Intimate Portrait** | Warm Fine Art / Editorial Boudoir · Timeless Noir · Moody Golden Hour · Soft Linen · Cinematic Velvet · Rose Silk · Chiaroscuro Bronze · Morning Window |
| **Film & Vintage** | Portra 400 Classic · Kodak Gold Nostalgia · Fuji Astia / Soft Film · Cinematic Teal & Orange · Retro Matte 70s · CineStill 800T · Ilford HP5 Plus · Kodachrome 64 |
| **Lifestyle & Natural Light** | Natural Daylight · Warm Sun-kissed · High-Key / Bright & Airy · Dark & Moody Interior · Classic Matte Monochrome · Coastal Breeze · Urban Coffee · Clean Documentary |
| **Weddings & Editorial** | Ivory Vows · Editorial Champagne · Garden Romance · Classic Chapel B&W · Golden Reception · Velvet Twilight · Fine Art Medium Format · Tuscany Sun |
| **Night & Urban Neon** | Tokyo Neon · Midnight Blade · Amber Streetlights · After Hours Matte · Nocturne Noir · Cyber Emerald · Blue Hour Skyline · Crimson Alley |
| **Landscape & Adventure** | Alpine Emerald · Golden Canyon · Nordic Mist · Dramatic Horizon · Autumn Woods · Glacier Crisp · Desert Dunes · Volcanic Monochrome |
| **Food & Product** | Crisp Bistro · Dark Table / Rustic · Fresh Citrus & Greens · Espresso & Roast · Clean Studio Product · Artisan Bakery · Luxury Cosmetics · Cocktail Lounge |
| **Architecture & Minimalism** | Concrete Brutalist · Scandi Minimal · Steel & Glass · Warm Travertine · Architectural Mono · Terracotta Modern · Zen Timber · Silver Gelatin Arch |

Also includes a **My Presets** category to save, reuse, import, and export custom recipes as JSON.

---

## Project Structure

```text
├── index.html
├── package.json
├── vite.config.ts
└── src/
    ├── App.tsx                          # Core state, IndexedDB sync, and batch workflow
    ├── presets.ts                       # 72 built-in presets, categories, and blending utilities
    ├── index.css                        # Neutral dark-room theme (Tailwind CSS v4)
    ├── assets/images/                   # System architecture diagram
    ├── i18n/
    │   ├── I18nContext.tsx              # Automatic browser language detection + EN/ES switcher
    │   └── translations.ts              # Complete EN/ES dictionaries (UI, tooltips, toasts, 72 presets)
    ├── types/
    │   └── editor.ts                    # Types for parameters, presets, photos, histograms, and export
    ├── engine/
    │   ├── colorPipeline.ts             # Deterministic 10-stage color engine (CPU / export)
    │   ├── webglRenderer.ts             # WebGL GPU shader for real-time previews
    │   └── workerPool.ts                # Parallel Web Worker pool with coalescing & caching
    ├── workers/
    │   └── imageProcessor.worker.ts     # Dedicated worker for histograms, thumbnails, and export
    ├── utils/
    │   ├── cropGeometry.ts              # Pure crop/aspect/rotation/straighten math & Canvas projection
    │   ├── sessionDb.ts                 # Private local persistence layer using IndexedDB
    │   ├── samplePhotos.ts              # Image decoding and IndexedDB session rehydration
    │   └── exportBatch.ts               # Parallel batch exporter to .ZIP (JSZip) or local folder
    └── components/
        ├── TopBar.tsx                   # Action bar, language switcher, and export progress
        ├── PresetPanel.tsx              # Collapsible catalog with instant search & category filter
        ├── ImageViewer.tsx              # Interactive WebGL viewer, Before/After & Crop Mode
        ├── AdjustmentPanel.tsx          # Right-hand darkroom controls panel
        ├── CropControls.tsx             # Aspect ratios, ±90° rotation, mirror flips & straighten
        ├── RgbHistogram.tsx             # Real-time RGB + Luminance histogram
        ├── ToneCurveEditor.tsx          # Interactive spline tone curve editor
        ├── HslMixer.tsx                 # 8-band HSL color mixer
        ├── Filmstrip.tsx                # Bottom filmstrip, batch crop toggle & clear session
        └── ExportModal.tsx              # Batch export settings and progress modal
```

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start the development server (port 3000)
npm run dev

# 3. Run TypeScript type checking
npm run lint

# 4. Build for production
npm run build
```

---

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4** + **Lucide React**
- **WebGL** (real-time GPU preview rendering)
- **Web Workers** + **OffscreenCanvas** + **Transferable ArrayBuffers**
- **IndexedDB** + **localStorage** (local-first persistence with zero backend)
- **JSZip** + **File System Access API** (batch export)

---

## License & Attribution

This project is licensed under the **Apache License 2.0** — see the [LICENSE](LICENSE) and [NOTICE](NOTICE) files for details.

You are free to use, modify, and distribute this software (including for commercial purposes), provided that you:

1. Include a copy of the [LICENSE](LICENSE) and retain all copyright notices.
2. Preserve the attribution in the [NOTICE](NOTICE) file crediting **Christopher Jimenez** ([LinkedIn](https://www.linkedin.com/in/christopherjv/) · [Repository](https://github.com/cjimenez2581/LumaBatch-Studio)).
3. Clearly document any significant changes made to modified files.

### Citation

If you use or reference **LumaBatch Studio** in a project, article, or derivative work, please cite it as:

> Jimenez, C. (2026). *LumaBatch Studio*. GitHub. https://github.com/cjimenez2581/LumaBatch-Studio

You can also use GitHub's **"Cite this repository"** button (powered by [CITATION.cff](CITATION.cff)).
