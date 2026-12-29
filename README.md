# LumaBatch Studio

Aplicación web profesional de edición fotográfica en lote inspirada en **Lightroom** y **Capture One** en modo oscuro neutro, con procesamiento **100% local en el navegador** (cero carga a servidores externos). Combina un motor de vista previa acelerado por GPU (**WebGL**) a 60–120 FPS con un **pool paralelo de Web Workers**, persistencia privada local con **IndexedDB**, **72 presets calibrados en 9 categorías colapsables (8 por categoría)** y exportación masiva a resolución completa en `.ZIP` o carpeta local.

---

## Arquitectura del Sistema

![Arquitectura de LumaBatch Studio](src/assets/images/lumabatch_architecture_72_1798565029703.jpg)

La aplicación está diseñada en cuatro capas desacopladas que se ejecutan íntegramente en el dispositivo del usuario:

1. **Espacio de Trabajo UI (`React 19` · `TypeScript` · `Tailwind CSS v4` · `i18n automático`)**
   - **Detección Automática de Idioma (`src/i18n/`)**: Cero etiquetas *hardcoded*. Detecta automáticamente el idioma del navegador del usuario (`navigator.languages` / `navigator.language`, con escucha de `languagechange`) soportando Español (`es`) e Inglés (`en`), sincroniza `<html lang>` y `document.title`, e incluye un selector rápido `ES`/`EN` en la barra superior.
   - **Catálogo de Presets**: Buscador instantáneo, menú desplegable compacto con conteo por categoría y acordeones colapsados por defecto (expandiendo automáticamente la categoría del preset activo).
   - **Visor Interactivo**: Comparador dividido **Antes / Después**, modos *Editada* y *Original*, botón *Ver original*, zoom, paneo y zona de arrastrar y soltar (*Drag & Drop*).
   - **Panel de Cuarto Oscuro**: Histograma RGB + Luminancia en vivo, deslizador de intensidad de preset (0–100%), editor interactivo de Curva de Tonos (spline cúbica monótona), Mezclador HSL de 8 bandas, Split Toning, Grano analógico y Viñeta óptica.
   - **Tira de Carrete (Filmstrip)**: Selección múltiple, filtros (*Todas / Aplicadas / Pendientes*), sincronización en lote y control de **Limpiar sesión** con confirmación en dos pasos.

2. **Motor Híbrido GPU + Paralelo**
   - **WebGL GPU Shader Engine (`src/engine/webglRenderer.ts`)**: Ejecuta las 10 etapas del pipeline de color directamente en GPU en `< 2 ms` para respuesta inmediata al mover cualquier deslizador, curva o canal HSL, con respaldo automático a Canvas 2D.
   - **Pool de Web Workers (`src/engine/workerPool.ts` & `src/workers/imageProcessor.worker.ts`)**: 2 a 4 hilos paralelos con buffers `Transferable` y coalescencia de trabajos para calcular el histograma RGB en vivo, generar miniaturas cacheadas por fotografía (`photoId`) y renderizar exportaciones a resolución completa mediante `OffscreenCanvas`.

3. **Persistencia Local Privada (`Zero Server Upload`)**
   - **IndexedDB (`lumabatch_studio_db`, `src/utils/sessionDb.ts`)**:
     - `blobs`: Binarios originales escritos una sola vez al importar.
     - `photos`: Recetas de edición, orden, selección y estado sincronizados con debounce de 300 ms y guardado inmediato al ocultar/cerrar la pestaña (`pagehide` / `visibilitychange`).
     - `meta`: Fotografía activa, categoría seleccionada y configuración de exportación.
   - **`localStorage`**: Almacenamiento de **Mis Presets** personalizados con exportación e importación en JSON.

4. **Motor de Exportación en Lote (`src/utils/exportBatch.ts`)**
   - Exportación paralela a resolución completa en **JPEG**, **PNG** o **WebP** con control de calidad, escala (`Original`, `75%`, `50%`, `2048px`, `1080px`), prefijo de archivo, barra de progreso real y cancelación instantánea.
   - Soporta empaquetado en archivo **`.ZIP`** (`JSZip`) o guardado directo en carpeta local mediante **File System Access API** (con respaldo automático a `.ZIP` en navegadores sin soporte).

---

## Pipeline de Color Determinístico (10 Etapas)

Tanto el shader WebGL como el motor CPU de los Web Workers comparten la misma secuencia matemática de 10 etapas (`src/engine/colorPipeline.ts` y `src/engine/webglRenderer.ts`):

1. **Balance de blancos** (Temperatura y Tinte)
2. **Dehaze** (Eliminación de bruma atmosférica y turbidez submarina)
3. **Exposición, Tonos y Contraste** (Altas luces, Sombras, Blancos y Negros)
4. **Claridad** (Contraste local mediante desenfoque separable)
5. **Mezclador Blanco y Negro** (pesos R/G/B) o **Mezclador HSL de 8 bandas** (Rojo, Naranja, Amarillo, Verde, Cian, Azul, Púrpura, Magenta)
6. **Vibrance y Saturación**
7. **Curva de Tonos** (LUT de 256 valores generada por spline cúbica monótona de Fritsch–Carlson)
8. **Split Toning** (Tono y saturación independientes para altas luces y sombras)
9. **Viñeta óptica radial** (Intensidad, punto medio y desvanecimiento)
10. **Grano analógico procedimental** (Cantidad, tamaño y rugosidad)

---

## Catálogo de Presets (72 Presets · 9 Categorías · 8 por Categoría)

| Categoría | Presets incluidos (8 por categoría) |
| :--- | :--- |
| **Fotografía Submarina** | Shallow Reef · Deep Blue / Dive · Sunray & Light · Coral Pop · Abyssal Monochrome · Tropical Lagoon · Kelp Forest · Sunken Wreck |
| **Boudoir & Retrato Íntimo** | Warm Fine Art / Editorial Boudoir · Timeless Noir · Moody Golden Hour · Soft Linen · Cinematic Velvet · Rose Silk · Chiaroscuro Bronze · Morning Window |
| **Film & Vintage** | Portra 400 Classic · Kodak Gold Nostalgia · Fuji Astia / Soft Film · Cinematic Teal & Orange · Retro Matte 70s · CineStill 800T · Ilford HP5 Plus · Kodachrome 64 |
| **Lifestyle & Luz Natural** | Natural Daylight · Warm Sun-kissed · High-Key / Bright & Airy · Dark & Moody Interior · Classic Matte Monochrome · Coastal Breeze · Urban Coffee · Clean Documentary |
| **Bodas y Editorial** | Ivory Vows · Editorial Champagne · Garden Romance · Classic Chapel B&W · Golden Reception · Velvet Twilight · Fine Art Medium Format · Tuscany Sun |
| **Nocturna y Neón Urbano** | Tokyo Neon · Midnight Blade · Amber Streetlights · After Hours Matte · Nocturne Noir · Cyber Emerald · Blue Hour Skyline · Crimson Alley |
| **Paisaje y Aventura** | Alpine Emerald · Golden Canyon · Nordic Mist · Dramatic Horizon · Autumn Woods · Glacier Crisp · Desert Dunes · Volcanic Monochrome |
| **Gastronomía y Producto** | Crisp Bistro · Dark Table / Rustic · Fresh Citrus & Greens · Espresso & Roast · Clean Studio Product · Artisan Bakery · Luxury Cosmetics · Cocktail Lounge |
| **Arquitectura y Minimalismo** | Concrete Brutalist · Scandi Minimal · Steel & Glass · Warm Travertine · Architectural Mono · Terracotta Modern · Zen Timber · Silver Gelatin Arch |

Además incluye la categoría **Mis Presets** para guardar, reutilizar, importar y exportar recetas propias en JSON.

---

## Estructura del Proyecto

```text
├── index.html
├── package.json
├── vite.config.ts
└── src/
    ├── App.tsx                          # Estado principal, sincronización IndexedDB y flujo en lote
    ├── presets.ts                       # Catálogo de 72 presets, categorías y utilidades de mezcla
    ├── index.css                        # Tema oscuro neutro de cuarto oscuro (Tailwind CSS v4)
    ├── assets/images/                   # Diagrama de arquitectura del proyecto
    ├── i18n/
    │   ├── I18nContext.tsx              # Detección automática del idioma del navegador + cambio ES/EN
    │   └── translations.ts              # Diccionarios completos ES/EN (UI, tooltips, avisos y 72 presets)
    ├── types/
    │   └── editor.ts                    # Tipos de parámetros, presets, fotos, histograma y exportación
    ├── engine/
    │   ├── colorPipeline.ts             # Motor determinístico de 10 etapas (CPU / exportación)
    │   ├── webglRenderer.ts             # Shader WebGL en GPU para vista previa en tiempo real
    │   └── workerPool.ts                # Pool paralelo de Web Workers con coalescencia y caché
    ├── workers/
    │   └── imageProcessor.worker.ts     # Worker dedicado para histogramas, miniaturas y exportación
    ├── utils/
    │   ├── sessionDb.ts                 # Capa de persistencia local privada con IndexedDB
    │   ├── samplePhotos.ts              # Decodificación de imágenes y reconstrucción desde IndexedDB
    │   └── exportBatch.ts               # Exportador paralelo a .ZIP (JSZip) o carpeta local
    └── components/
        ├── TopBar.tsx                   # Barra superior de acciones y progreso de exportación
        ├── PresetPanel.tsx              # Catálogo colapsable con buscador y filtro desplegable
        ├── ImageViewer.tsx              # Visor WebGL interactivo con comparador Antes/Después
        ├── AdjustmentPanel.tsx          # Panel derecho de controles de cuarto oscuro
        ├── RgbHistogram.tsx             # Histograma RGB + Luminancia en tiempo real
        ├── ToneCurveEditor.tsx          # Editor interactivo de curva spline
        ├── HslMixer.tsx                 # Mezclador cromático HSL de 8 bandas
        ├── Filmstrip.tsx                # Carrete inferior, selección múltiple y limpiar sesión
        └── ExportModal.tsx              # Modal de configuración y seguimiento de exportación
```

---

## Ejecución Local

```bash
# 1. Instalar dependencias
npm install

# 2. Iniciar servidor de desarrollo (puerto 3000)
npm run dev

# 3. Verificar tipos TypeScript
npm run lint

# 4. Compilar para producción
npm run build
```

---

## Tecnologías Principales

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4** + **Lucide React**
- **WebGL** (renderizado de vista previa en tiempo real en GPU)
- **Web Workers** + **OffscreenCanvas** + **Transferable ArrayBuffers**
- **IndexedDB** + **localStorage** (persistencia local sin backend)
- **JSZip** + **File System Access API** (exportación en lote)
