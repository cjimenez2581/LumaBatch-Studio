import {
  CropAspectPreset,
  CropGridOverlay,
  ExportFormat,
  ExportScaleMode,
  HslChannelKey,
  PresetCategory,
} from '../types/editor';

export type Locale = 'en' | 'es';

export interface TranslationDictionary {
  app: {
    brand: string;
    title: string;
  };
  topBar: {
    batchActionsAria: string;
    photoSingular: string;
    photoPlural: string;
    appliedSingular: string;
    appliedPlural: string;
    importPhotos: string;
    applyToAll: string;
    applyToAllTitle: string;
    reset: string;
    resetTitle: string;
    batchProgress: string;
    exportBatch: string;
    languageSwitchAria: string;
    languageSwitchTitle: string;
    aboutAria: string;
    aboutTitle: string;
  };
  presetPanel: {
    catalogTitle: string;
    searchPlaceholder: string;
    searchAria: string;
    clearSearchAria: string;
    filterCategoryAria: string;
    originalNoPreset: string;
    importJson: string;
    exportJson: string;
    emptyCustom: string;
    emptySearch: string;
    emptyCustomHint: string;
    activeTag: string;
    previewAlt: string;
    applyToBatch: string;
    deletePresetAria: string;
    categories: Record<PresetCategory | 'all', string>;
  };
  presetSubtitles: Record<string, string>;
  viewer: {
    splitMode: string;
    editedMode: string;
    originalMode: string;
    peekOriginal: string;
    peekOriginalTitle: string;
    zoomOutAria: string;
    zoomResetTitle: string;
    zoomInAria: string;
    zoomToggleAria: string;
    zoomToggleTitle: string;
    emptyTitle: string;
    emptyDescription: string;
    selectPhotos: string;
    beforeLabel: string;
    afterLabel: string;
    splitSliderAria: string;
    dragToPan: string;
    dropTitle: string;
    dropSubtitle: string;
    originalNoPreset: string;
    noActivePhoto: string;
    processing: string;
  };
  adjustments: {
    doubleClickReset: string;
    intensityWithPreset: string;
    noActivePreset: string;
    presetIntensityAria: string;
    savePreset: string;
    clearAdjustments: string;
    clearAdjustmentsTitle: string;
    presetNamePlaceholder: string;
    confirmSaveAria: string;
    cancel: string;
    sections: {
      whiteBalanceLight: string;
      presenceColor: string;
      toneCurve: string;
      hslMixer: string;
      splitToning: string;
      grainVignette: string;
    };
    sliders: {
      temperature: string;
      tint: string;
      exposure: string;
      contrast: string;
      highlights: string;
      shadows: string;
      whites: string;
      blacks: string;
      clarity: string;
      dehaze: string;
      vibrance: string;
      saturation: string;
      bwToggle: string;
      hlHue: string;
      hlSat: string;
      shHue: string;
      shSat: string;
      grainAmount: string;
      grainSize: string;
      grainRoughness: string;
      vignetteAmount: string;
      vignetteMidpoint: string;
      vignetteFeather: string;
    };
  };
  histogram: {
    title: string;
    zones: string;
    ariaLabel: string;
  };
  toneCurve: {
    inOut: string;
    blacksWhites: string;
    resetTitle: string;
    reset: string;
    ariaLabel: string;
    hint: string;
  };
  hsl: {
    channels: Record<HslChannelKey, string>;
    channelAria: string;
    resetChannel: string;
    hue: string;
    saturation: string;
    luminance: string;
  };
  filmstrip: {
    ariaLabel: string;
    allTab: string;
    appliedTab: string;
    pendingTab: string;
    selectedSingular: string;
    selectedPlural: string;
    confirmClear: string;
    cancel: string;
    clearSession: string;
    clearSessionTitle: string;
    deselectAll: string;
    selectAll: string;
    applyToSelected: string;
    selectForBatchAria: string;
    removePhotoAria: string;
    appliedStatus: string;
    pendingStatus: string;
    addPhotos: string;
    includeCropLabel: string;
    includeCropTitle: string;
    croppedBadgeTitle: string;
  };
  crop: {
    sectionTitle: string;
    cropModeButton: string;
    cropModeTitle: string;
    doneButton: string;
    doneTitle: string;
    resetCrop: string;
    resetCropTitle: string;
    aspectRatioLabel: string;
    lockAspectTitle: string;
    unlockAspectTitle: string;
    swapOrientationTitle: string;
    customWidthAria: string;
    customHeightAria: string;
    transformLabel: string;
    rotateLeftTitle: string;
    rotateRightTitle: string;
    flipHorizontalTitle: string;
    flipVerticalTitle: string;
    straightenLabel: string;
    gridLabel: string;
    gridAria: string;
    outputDimensions: string;
    dragHint: string;
    includeInBatchLabel: string;
    includeInBatchHint: string;
    aspects: Record<CropAspectPreset, string>;
    grids: Record<CropGridOverlay, string>;
  };
  exportModal: {
    title: string;
    subtitle: string;
    closeAria: string;
    scopeLabel: string;
    allBatch: string;
    selectedOnly: string;
    photoSingular: string;
    photoPlural: string;
    formatLabel: string;
    formatNotes: Record<ExportFormat, string>;
    pngCompression: string;
    quality: string;
    lossless: string;
    exportQualityAria: string;
    scaleLabel: string;
    scaleOptions: Record<ExportScaleMode, string>;
    prefixLabel: string;
    prefixPlaceholder: string;
    examplePrefix: string;
    sampleFileFallback: string;
    destinationLabel: string;
    zipTitle: string;
    zipSubtitle: string;
    folderTitle: string;
    folderApi: string;
    folderFallback: string;
    doneMessage: string;
    defaultError: string;
    defaultProcessing: string;
    completedOf: string;
    phasePackaging: string;
    phaseSaving: string;
    phaseRendering: string;
    phaseDone: string;
    cancelExport: string;
    close: string;
    exportAction: string;
  };
  aboutModal: {
    subtitle: string;
    closeAria: string;
    privacyNote: string;
    createdBy: string;
    licenseLabel: string;
    licenseDescription: string;
    viewLicense: string;
    viewNotice: string;
    citationLabel: string;
    copyCitation: string;
    copied: string;
    close: string;
  };
  exportRuntime: {
    readSourceFailed: string;
    noSelectedPhotos: string;
    packagingZip: string;
    zipFileUnit: string;
  };
  toasts: {
    restoringSession: string;
    sessionRestoredOne: string;
    sessionRestoredMany: string;
    invalidImageFiles: string;
    localStorageFull: string;
    importedOne: string;
    importedMany: string;
    loadSomeFailed: string;
    manualReset: string;
    photoReset: string;
    appliedToAll: string;
    appliedToAllWithCrop: string;
    presetAppliedToBatch: string;
    appliedToSelected: string;
    appliedToSelectedWithCrop: string;
    cropReset: string;
    customPresetSubtitle: string;
    customPresetDescription: string;
    presetSaved: string;
    presetDeleted: string;
    presetsExported: string;
    presetsImported: string;
    invalidJsonPresets: string;
    sessionCleared: string;
    exportedToFolder: string;
    exportedToZip: string;
    unexpectedExportError: string;
    customPresetsFilename: string;
  };
}

export function formatMessage(
  template: string,
  values: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in values ? String(values[key]) : `{${key}}`
  );
}

const ES_TRANSLATIONS: TranslationDictionary = {
  app: {
    brand: 'LumaBatch Studio',
    title: 'LumaBatch Studio — Editor Fotográfico en Lote',
  },
  topBar: {
    batchActionsAria: 'Acciones de edición en lote',
    photoSingular: 'foto',
    photoPlural: 'fotos',
    appliedSingular: 'aplicada',
    appliedPlural: 'aplicadas',
    importPhotos: 'Importar fotos',
    applyToAll: 'Aplicar preset a todo el lote',
    applyToAllTitle: 'Sincronizar el preset y ajustes de esta foto con todo el lote',
    reset: 'Restablecer',
    resetTitle: 'Restablecer todos los ajustes de la foto activa',
    batchProgress: 'Progreso lote',
    exportBatch: 'Exportar lote',
    languageSwitchAria: 'Cambiar idioma de la interfaz',
    languageSwitchTitle: 'Idioma de la interfaz (detectado automáticamente)',
    aboutAria: 'Acerca de LumaBatch Studio',
    aboutTitle: 'Acerca de y Licencia',
  },
  presetPanel: {
    catalogTitle: 'Catálogo de Presets',
    searchPlaceholder: 'Buscar preset...',
    searchAria: 'Buscar preset',
    clearSearchAria: 'Limpiar búsqueda',
    filterCategoryAria: 'Filtrar presets por categoría',
    originalNoPreset: 'Original (Sin preset)',
    importJson: 'Importar JSON',
    exportJson: 'Exportar JSON',
    emptyCustom: 'Aún no has guardado presets personalizados.',
    emptySearch: 'No hay presets que coincidan con tu búsqueda.',
    emptyCustomHint: 'Ajusta una foto en el panel derecho y pulsa «Guardar preset».',
    activeTag: 'Activo',
    previewAlt: 'Vista previa {name}',
    applyToBatch: 'Aplicar a todo el lote',
    deletePresetAria: 'Eliminar preset {name}',
    categories: {
      all: 'Todas las categorías',
      underwater: 'Fotografía Submarina',
      boudoir: 'Boudoir & Retrato Íntimo',
      film: 'Film & Vintage',
      lifestyle: 'Lifestyle & Luz Natural',
      wedding: 'Bodas y Editorial',
      night: 'Nocturna y Neón Urbano',
      landscape: 'Paisaje y Aventura',
      food: 'Gastronomía y Producto',
      architecture: 'Arquitectura y Minimalismo',
      custom: 'Mis Presets',
    },
  },
  presetSubtitles: {
    'uw-shallow-reef': 'Arrecife Somero · 0–5m',
    'uw-deep-blue': 'Azul Profundo · 6–20m',
    'uw-sunray-light': 'Rayos de Sol',
    'uw-coral-pop': 'Explosión Coralina',
    'uw-abyssal-mono': 'Monocromo Marino',
    'uw-tropical-turquoise': 'Turquesa Cristal · Snorkel',
    'uw-kelp-emerald': 'Aguas Verdes · Agua Fría',
    'uw-wreck-mystery': 'Pecio Profundo · Dramático',
    'boudoir-warm-fine-art': 'Cálido Analógico · Formato Medio',
    'boudoir-timeless-noir': 'Blanco y Negro Boudoir',
    'boudoir-moody-golden': 'Ámbar Íntimo',
    'boudoir-soft-linen': 'High-Key Etéreo',
    'boudoir-cinematic-velvet': 'Sombras Frías · Piel Cálida',
    'boudoir-rose-silk': 'Seda Rosada · Delicado',
    'boudoir-chiaroscuro-bronze': 'Claroscuro · Bronce',
    'boudoir-morning-window': 'Luz de Ventana · Neutro',
    'film-portra-400': 'Película 35mm Clásica',
    'film-kodak-gold': 'Cálido Retro · Grano Denso',
    'film-fuji-astia': 'Pastel Suave · Verdes Fríos',
    'film-teal-orange': 'Cine Blockbuster',
    'film-retro-matte-70s': 'Mate Extremo · Sepia 70s',
    'film-cinestill-800t': 'Tungsteno · Halación Nocturna',
    'film-ilford-hp5': 'B&W 400 · Grano Clásico',
    'film-kodachrome-64': 'Diapositiva · Colores Ricos',
    'life-natural-daylight': 'Luz Natural Equilibrada',
    'life-warm-sunkissed': 'Dorado Solar',
    'life-high-key-airy': 'Luminoso y Aireado',
    'life-dark-moody': 'Atmósfera Terrosa Profunda',
    'life-matte-mono': 'Monocromo Mate Neutro',
    'life-coastal-breeze': 'Brisa Costera · Verano',
    'life-urban-coffee': 'Café de Barrio · Cálido',
    'life-clean-documentary': 'Documental Fiel · Prensa',
    'wedding-ivory-vows': 'Marfil Nupcial',
    'wedding-editorial-champagne': 'Revista Nupcial · Cálido',
    'wedding-garden-romance': 'Jardín Romántico · Salvia',
    'wedding-classic-chapel-bw': 'Ceremonia Monocromo',
    'wedding-golden-reception': 'Recepción Dorada · Velas',
    'wedding-velvet-twilight': 'Hora Azul · Elegante',
    'wedding-fine-art-medium': 'Formato Medio · Fuji 400H',
    'wedding-tuscany-sun': 'Sol Toscano · Destino',
    'night-tokyo-neon': 'Neón Urbano · Cian y Magenta',
    'night-midnight-blade': 'Cian Nocturno · Lluvia',
    'night-amber-streetlights': 'Farolas Ámbar · Cine Urbano',
    'night-after-hours-matte': 'Nocturna Editorial Mate',
    'night-nocturne-noir': 'Callejero B&W · ISO 3200',
    'night-cyber-emerald': 'Lluvia Neón · Verde Esmeralda',
    'night-blue-hour-city': 'Hora Azul · Horizonte',
    'night-crimson-alley': 'Rojo Carmesí · Callejón',
    'land-alpine-emerald': 'Bosque Esmeralda · Montaña',
    'land-golden-canyon': 'Atardecer Dorado · Relieve',
    'land-nordic-mist': 'Niebla Nórdica · Desaturado',
    'land-dramatic-horizon': 'Horizonte HDR Natural',
    'land-autumn-woods': 'Bosque Otoñal · Cobre',
    'land-glacier-crisp': 'Glaciar · Nieve y Hielo',
    'land-desert-dunes': 'Dunas · Arena y Ocre',
    'land-volcanic-mono': 'Paisaje B&W · Fine Art',
    'food-crisp-bistro': 'Bistró Luminoso · Vajilla',
    'food-dark-table': 'Mesa Oscura · Claroscuro',
    'food-fresh-citrus': 'Fresco Natural · Vibrante',
    'food-espresso-roast': 'Tostado Cálido · Café',
    'food-clean-studio': 'Catálogo Neutro · E-Commerce',
    'food-artisan-bakery': 'Panadería · Dorado Suave',
    'food-luxury-cosmetics': 'Cosmética · Editorial',
    'food-cocktail-lounge': 'Coctelería · Barra Nocturna',
    'arch-concrete-brutalist': 'Hormigón Brutalista',
    'arch-scandi-minimal': 'Minimalismo Nórdico',
    'arch-steel-glass': 'Acero y Cristal · Urbano',
    'arch-warm-travertine': 'Piedra y Sol · Mediterráneo',
    'arch-geometric-mono': 'B&W Geométrico · Galería',
    'arch-terracotta-modern': 'Terracota · Bauhaus',
    'arch-zen-wood': 'Madera Japonesa · Wabi-Sabi',
    'arch-high-contrast-silver': 'Plata Gelatina · B&W Puro',
  },
  viewer: {
    splitMode: 'Antes / Después',
    editedMode: 'Editada',
    originalMode: 'Original',
    peekOriginal: 'Ver original',
    peekOriginalTitle: 'Mantén pulsado para comparar con la foto original',
    zoomOutAria: 'Alejar',
    zoomResetTitle: 'Restablecer zoom al ajuste de pantalla',
    zoomInAria: 'Acercar',
    zoomToggleAria: 'Alternar 100% / Ajustar',
    zoomToggleTitle: 'Alternar vista Ajustar / 200%',
    emptyTitle: 'Arrastra tus fotografías aquí',
    emptyDescription:
      'Importa múltiples archivos JPEG, PNG o WebP para aplicar presets en lote y exportar sin salir de tu navegador.',
    selectPhotos: 'Seleccionar fotos',
    beforeLabel: 'Antes',
    afterLabel: 'Después',
    splitSliderAria: 'Deslizador comparativo Antes y Después',
    dragToPan: 'Arrastra para mover',
    dropTitle: 'Suelta tus fotos para añadirlas a la cola de lote',
    dropSubtitle: 'JPEG, PNG o WebP · Procesamiento local',
    originalNoPreset: 'Original sin preset',
    noActivePhoto: 'Sin fotografía activa',
    processing: 'Procesando...',
  },
  adjustments: {
    doubleClickReset: 'Doble clic para restablecer',
    intensityWithPreset: 'Intensidad · {name}',
    noActivePreset: 'Sin preset activo',
    presetIntensityAria: 'Intensidad del preset',
    savePreset: 'Guardar preset',
    clearAdjustments: 'Limpiar ajustes',
    clearAdjustmentsTitle: 'Poner en cero los ajustes manuales',
    presetNamePlaceholder: 'Nombre del preset...',
    confirmSaveAria: 'Confirmar guardar preset',
    cancel: 'Cancelar',
    sections: {
      whiteBalanceLight: 'Balance de Blancos y Luz',
      presenceColor: 'Presencia y Color',
      toneCurve: 'Curva de Tonos',
      hslMixer: 'Mezclador HSL',
      splitToning: 'Split Toning',
      grainVignette: 'Grano de Película y Viñeta',
    },
    sliders: {
      temperature: 'Temperatura',
      tint: 'Tinte',
      exposure: 'Exposición',
      contrast: 'Contraste',
      highlights: 'Altas Luces',
      shadows: 'Sombras',
      whites: 'Blancos',
      blacks: 'Negros',
      clarity: 'Claridad',
      dehaze: 'Neblina (Dehaze)',
      vibrance: 'Intensidad (Vibrance)',
      saturation: 'Saturación',
      bwToggle: 'Blanco y Negro (B&W)',
      hlHue: 'Luces · Tono',
      hlSat: 'Luces · Saturación',
      shHue: 'Sombras · Tono',
      shSat: 'Sombras · Saturación',
      grainAmount: 'Grano · Cantidad',
      grainSize: 'Grano · Tamaño',
      grainRoughness: 'Grano · Rugosidad',
      vignetteAmount: 'Viñeta · Cantidad',
      vignetteMidpoint: 'Viñeta · Punto medio',
      vignetteFeather: 'Viñeta · Desvanecimiento',
    },
  },
  histogram: {
    title: 'Histograma RGB',
    zones: 'Sombras · Medios · Luces',
    ariaLabel: 'Histograma RGB en tiempo real',
  },
  toneCurve: {
    inOut: 'Ent {x} · Sal {y}',
    blacksWhites: 'N: {blacks} · B: {whites}',
    resetTitle: 'Restablecer curva de tonos',
    reset: 'Restablecer',
    ariaLabel: 'Editor interactivo de curva de tonos',
    hint: 'Arrastra nodos · Clic para añadir punto · Doble clic para quitar',
  },
  hsl: {
    channels: {
      red: 'Rojo',
      orange: 'Naranja',
      yellow: 'Amarillo',
      green: 'Verde',
      cyan: 'Cian',
      blue: 'Azul',
      purple: 'Púrpura',
      magenta: 'Magenta',
    },
    channelAria: 'Canal {label}',
    resetChannel: 'Restablecer canal',
    hue: 'Tono',
    saturation: 'Saturación',
    luminance: 'Luminancia',
  },
  filmstrip: {
    ariaLabel: 'Tira de carrete del lote',
    allTab: 'Todas ({count})',
    appliedTab: 'Aplicadas ({count})',
    pendingTab: 'Pendientes ({count})',
    selectedSingular: '{count} seleccionada',
    selectedPlural: '{count} seleccionadas',
    confirmClear: 'Confirmar vaciar',
    cancel: 'Cancelar',
    clearSession: 'Limpiar sesión',
    clearSessionTitle: 'Vaciar lote y limpiar sesión guardada en IndexedDB',
    deselectAll: 'Deseleccionar todo',
    selectAll: 'Seleccionar todo',
    applyToSelected: 'Aplicar a seleccionadas ({count})',
    selectForBatchAria: 'Seleccionar {name} para lote',
    removePhotoAria: 'Quitar {name}',
    appliedStatus: 'Aplicado',
    pendingStatus: 'Pendiente',
    addPhotos: 'Añadir fotos',
    includeCropLabel: 'Incluir recorte',
    includeCropTitle: 'Incluir recorte, proporción y rotación al sincronizar el lote',
    croppedBadgeTitle: 'Recorte o transformación activa',
  },
  crop: {
    sectionTitle: 'Recorte y Encuadre',
    cropModeButton: 'Recortar',
    cropModeTitle: 'Activar o salir del modo recorte interactivo (atajo R)',
    doneButton: 'Listo',
    doneTitle: 'Confirmar recorte y volver a la vista normal (Enter)',
    resetCrop: 'Restablecer encuadre',
    resetCropTitle: 'Volver al fotograma original sin perder ajustes de color',
    aspectRatioLabel: 'Relación de aspecto',
    lockAspectTitle: 'Bloquear proporción',
    unlockAspectTitle: 'Desbloquear proporción (libre)',
    swapOrientationTitle: 'Invertir orientación (horizontal / vertical)',
    customWidthAria: 'Ancho de proporción personalizada',
    customHeightAria: 'Alto de proporción personalizada',
    transformLabel: 'Rotación y espejo',
    rotateLeftTitle: 'Rotar 90° a la izquierda',
    rotateRightTitle: 'Rotar 90° a la derecha',
    flipHorizontalTitle: 'Voltear horizontalmente (espejo)',
    flipVerticalTitle: 'Voltear verticalmente (espejo)',
    straightenLabel: 'Enderezar',
    gridLabel: 'Rejilla',
    gridAria: 'Tipo de rejilla compositiva',
    outputDimensions: '{w} × {h} px',
    dragHint: 'Arrastra esquinas o bordes · Enter para finalizar · Esc para salir',
    includeInBatchLabel: 'Incluir recorte al sincronizar lote',
    includeInBatchHint: 'Aplica proporción y giro centrados en cada foto destino',
    aspects: {
      original: 'Original',
      free: 'Libre',
      '1:1': '1:1 (Cuadrado)',
      '4:5': '4:5 (Retrato IG)',
      '3:4': '3:4 (Vertical)',
      '2:3': '2:3 (35mm Vertical)',
      '5:4': '5:4 (Editorial)',
      '4:3': '4:3 (Clásico)',
      '3:2': '3:2 (35mm)',
      '16:9': '16:9 (Panorámico)',
      '9:16': '9:16 (Historia / Reel)',
      '21:9': '21:9 (Cinemascope)',
      custom: 'Personalizada',
    },
    grids: {
      thirds: 'Tercios',
      golden: 'Áurea',
      diagonal: 'Diagonal',
      none: 'Sin rejilla',
    },
  },
  exportModal: {
    title: 'Exportación en Lote a Resolución Completa',
    subtitle: 'Procesamiento paralelo en segundo plano · {count} Web Workers activos',
    closeAria: 'Cerrar ventana de exportación',
    scopeLabel: 'Alcance del lote',
    allBatch: 'Todo el lote',
    selectedOnly: 'Solo seleccionadas',
    photoSingular: 'foto',
    photoPlural: 'fotos',
    formatLabel: 'Formato de salida',
    formatNotes: {
      'image/jpeg': 'Ligero · Ideal para lotes',
      'image/webp': 'Alta compresión web',
      'image/png': 'Sin pérdida',
    },
    pngCompression: 'Compresión PNG',
    quality: 'Calidad',
    lossless: 'Sin pérdida',
    exportQualityAria: 'Calidad de exportación',
    scaleLabel: 'Escala de tamaño',
    scaleOptions: {
      original: 'Original (100%)',
      '75': '75% de resolución',
      '50': '50% de resolución',
      max2048: 'Lado largo máx. 2048 px',
      max1080: 'Lado largo máx. 1080 px',
    },
    prefixLabel: 'Prefijo de archivo',
    prefixPlaceholder: 'ej. Editorial_',
    examplePrefix: 'Ejemplo: {filename}',
    sampleFileFallback: 'foto_sesion.jpg',
    destinationLabel: 'Método de descarga',
    zipTitle: 'Archivo .ZIP',
    zipSubtitle: 'Paquete único listo para entregar',
    folderTitle: 'Carpeta local',
    folderApi: 'File System Access API',
    folderFallback: 'Respaldo automático a .ZIP en iframe',
    doneMessage: 'Lote exportado ({count} fotos)',
    defaultError: 'Error durante la exportación',
    defaultProcessing: 'Procesando en Web Workers...',
    completedOf: '{completed} / {total} completadas',
    phasePackaging: 'Empaquetando ZIP',
    phaseSaving: 'Guardando archivos',
    phaseRendering: 'Renderizando en Web Workers',
    phaseDone: 'Finalizado',
    cancelExport: 'Cancelar exportación',
    close: 'Cerrar',
    exportAction: 'Exportar {count} {unit}',
  },
  aboutModal: {
    subtitle: 'Editor fotográfico por lotes 100% local · WebGL + Web Workers',
    closeAria: 'Cerrar ventana de información',
    privacyNote:
      'Todo el procesamiento ocurre localmente en tu navegador (WebGL, Web Workers e IndexedDB). Tus fotos nunca se suben a ningún servidor.',
    createdBy: 'Creado por',
    licenseLabel: 'Licencia y atribución',
    licenseDescription:
      'Software de código abierto bajo Apache License 2.0. Puedes usarlo, modificarlo y distribuirlo libremente (incluso con fines comerciales) conservando el aviso de copyright y la atribución del archivo NOTICE.',
    viewLicense: 'Ver LICENSE',
    viewNotice: 'Ver NOTICE',
    citationLabel: 'Citar este proyecto',
    copyCitation: 'Copiar cita',
    copied: 'Copiado',
    close: 'Cerrar',
  },
  exportRuntime: {
    readSourceFailed: 'No se pudo leer el archivo fuente de {name}',
    noSelectedPhotos: 'No hay fotos seleccionadas para exportar.',
    packagingZip: 'Empaquetando archivo .ZIP...',
    zipFileUnit: 'fotos',
  },
  toasts: {
    restoringSession: 'Restaurando sesión guardada...',
    sessionRestoredOne: 'Sesión restaurada (1 foto)',
    sessionRestoredMany: 'Sesión restaurada ({count} fotos)',
    invalidImageFiles: 'Selecciona archivos de imagen válidos (JPEG, PNG o WebP).',
    localStorageFull: 'Espacio local lleno: la sesión actual seguirá en memoria.',
    importedOne: 'Importada: {name}',
    importedMany: '{count} fotografías añadidas al lote',
    loadSomeFailed: 'No se pudieron cargar algunas imágenes.',
    manualReset: 'Ajustes manuales restablecidos',
    photoReset: 'Foto restablecida a original',
    appliedToAll: 'Ajustes aplicados a todo el lote ({count} fotos)',
    appliedToAllWithCrop: 'Ajustes y recorte aplicados a todo el lote ({count} fotos)',
    presetAppliedToBatch: '«{name}» aplicado a todo el lote ({count} fotos)',
    appliedToSelected: 'Ajustes aplicados a {count} fotos seleccionadas',
    appliedToSelectedWithCrop: 'Ajustes y recorte aplicados a {count} fotos seleccionadas',
    cropReset: 'Encuadre restablecido al fotograma original',
    customPresetSubtitle: 'Preset personalizado',
    customPresetDescription: 'Receta guardada por el usuario desde el panel de ajustes.',
    presetSaved: 'Preset guardado: «{name}»',
    presetDeleted: 'Preset personalizado eliminado',
    presetsExported: 'Presets personalizados exportados en JSON',
    presetsImported: '{count} presets importados',
    invalidJsonPresets: 'El archivo JSON no contiene presets válidos.',
    sessionCleared: 'Sesión local limpiada',
    exportedToFolder: '{count} fotos guardadas en carpeta local',
    exportedToZip: 'Archivo ZIP descargado con {count} fotos',
    unexpectedExportError: 'Error inesperado al exportar el lote.',
    customPresetsFilename: 'LumaBatch_MisPresets.json',
  },
};

const EN_TRANSLATIONS: TranslationDictionary = {
  app: {
    brand: 'LumaBatch Studio',
    title: 'LumaBatch Studio — Batch Photo Editor',
  },
  topBar: {
    batchActionsAria: 'Batch editing actions',
    photoSingular: 'photo',
    photoPlural: 'photos',
    appliedSingular: 'applied',
    appliedPlural: 'applied',
    importPhotos: 'Import photos',
    applyToAll: 'Apply preset to all',
    applyToAllTitle: 'Sync this photo preset and adjustments across the entire batch',
    reset: 'Reset',
    resetTitle: 'Reset all adjustments on the active photo',
    batchProgress: 'Batch progress',
    exportBatch: 'Export batch',
    languageSwitchAria: 'Switch interface language',
    languageSwitchTitle: 'Interface language (auto-detected from browser)',
    aboutAria: 'About LumaBatch Studio',
    aboutTitle: 'About & License',
  },
  presetPanel: {
    catalogTitle: 'Preset Catalog',
    searchPlaceholder: 'Search preset...',
    searchAria: 'Search preset',
    clearSearchAria: 'Clear search',
    filterCategoryAria: 'Filter presets by category',
    originalNoPreset: 'Original (No preset)',
    importJson: 'Import JSON',
    exportJson: 'Export JSON',
    emptyCustom: 'No custom presets saved yet.',
    emptySearch: 'No presets match your search.',
    emptyCustomHint: 'Edit a photo in the right panel and click "Save preset".',
    activeTag: 'Active',
    previewAlt: '{name} preview',
    applyToBatch: 'Apply to entire batch',
    deletePresetAria: 'Delete preset {name}',
    categories: {
      all: 'All categories',
      underwater: 'Underwater Photography',
      boudoir: 'Boudoir & Intimate Portrait',
      film: 'Film & Vintage',
      lifestyle: 'Lifestyle & Natural Light',
      wedding: 'Wedding & Editorial',
      night: 'Night & Urban Neon',
      landscape: 'Landscape & Adventure',
      food: 'Food & Product',
      architecture: 'Architecture & Minimalism',
      custom: 'My Presets',
    },
  },
  presetSubtitles: {
    'uw-shallow-reef': 'Shallow Reef · 0–5m',
    'uw-deep-blue': 'Deep Blue · 6–20m',
    'uw-sunray-light': 'Sunbeams & Clarity',
    'uw-coral-pop': 'Coral Color Boost',
    'uw-abyssal-mono': 'Marine Monochrome',
    'uw-tropical-turquoise': 'Crystal Turquoise · Snorkel',
    'uw-kelp-emerald': 'Green Water · Cold Dive',
    'uw-wreck-mystery': 'Deep Wreck · Dramatic',
    'boudoir-warm-fine-art': 'Warm Analog · Medium Format',
    'boudoir-timeless-noir': 'Boudoir Black & White',
    'boudoir-moody-golden': 'Intimate Amber',
    'boudoir-soft-linen': 'Ethereal High-Key',
    'boudoir-cinematic-velvet': 'Cool Shadows · Warm Skin',
    'boudoir-rose-silk': 'Blush Silk · Delicate',
    'boudoir-chiaroscuro-bronze': 'Chiaroscuro · Bronze',
    'boudoir-morning-window': 'Window Light · Neutral',
    'film-portra-400': 'Classic 35mm Negative',
    'film-kodak-gold': 'Warm Retro · Rich Grain',
    'film-fuji-astia': 'Soft Pastel · Cool Greens',
    'film-teal-orange': 'Blockbuster Cinema',
    'film-retro-matte-70s': 'Heavy Matte · 70s Sepia',
    'film-cinestill-800t': 'Tungsten · Night Halation',
    'film-ilford-hp5': 'B&W 400 · Classic Grain',
    'film-kodachrome-64': 'Slide Film · Rich Color',
    'life-natural-daylight': 'Balanced Natural Light',
    'life-warm-sunkissed': 'Golden Sunlight',
    'life-high-key-airy': 'Bright & Airy',
    'life-dark-moody': 'Deep Earthy Atmosphere',
    'life-matte-mono': 'Neutral Matte Monochrome',
    'life-coastal-breeze': 'Coastal Breeze · Summer',
    'life-urban-coffee': 'Neighborhood Cafe · Warm',
    'life-clean-documentary': 'True Documentary · Press',
    'wedding-ivory-vows': 'Bridal Ivory',
    'wedding-editorial-champagne': 'Bridal Magazine · Warm',
    'wedding-garden-romance': 'Garden Romance · Sage',
    'wedding-classic-chapel-bw': 'Ceremony Monochrome',
    'wedding-golden-reception': 'Candlelight Reception',
    'wedding-velvet-twilight': 'Blue Hour · Elegant',
    'wedding-fine-art-medium': 'Medium Format · Fuji 400H',
    'wedding-tuscany-sun': 'Tuscan Sun · Destination',
    'night-tokyo-neon': 'Urban Neon · Cyan & Magenta',
    'night-midnight-blade': 'Night Cyan · Rain',
    'night-amber-streetlights': 'Amber Sodium · Street Film',
    'night-after-hours-matte': 'Editorial Night Matte',
    'night-nocturne-noir': 'Street B&W · ISO 3200',
    'night-cyber-emerald': 'Neon Rain · Emerald Green',
    'night-blue-hour-city': 'Blue Hour · Skyline',
    'night-crimson-alley': 'Crimson Neon · Alley',
    'land-alpine-emerald': 'Emerald Forest · Mountain',
    'land-golden-canyon': 'Golden Sunset · Relief',
    'land-nordic-mist': 'Nordic Mist · Muted',
    'land-dramatic-horizon': 'Natural HDR Horizon',
    'land-autumn-woods': 'Autumn Woods · Copper',
    'land-glacier-crisp': 'Glacier · Snow & Ice',
    'land-desert-dunes': 'Dunes · Sand & Ochre',
    'land-volcanic-mono': 'Landscape B&W · Fine Art',
    'food-crisp-bistro': 'Bright Bistro · Tableware',
    'food-dark-table': 'Dark Table · Chiaroscuro',
    'food-fresh-citrus': 'Fresh Natural · Vibrant',
    'food-espresso-roast': 'Warm Roast · Coffee',
    'food-clean-studio': 'Neutral Catalog · E-Commerce',
    'food-artisan-bakery': 'Bakery · Soft Golden Crust',
    'food-luxury-cosmetics': 'Cosmetics · Editorial',
    'food-cocktail-lounge': 'Mixology · Night Bar',
    'arch-concrete-brutalist': 'Brutalist Concrete',
    'arch-scandi-minimal': 'Nordic Minimalism',
    'arch-steel-glass': 'Steel & Glass · Urban',
    'arch-warm-travertine': 'Limestone & Sun · Mediterranean',
    'arch-geometric-mono': 'Geometric B&W · Gallery',
    'arch-terracotta-modern': 'Terracotta · Bauhaus',
    'arch-zen-wood': 'Japanese Timber · Wabi-Sabi',
    'arch-high-contrast-silver': 'Silver Gelatin · Pure B&W',
  },
  viewer: {
    splitMode: 'Before / After',
    editedMode: 'Edited',
    originalMode: 'Original',
    peekOriginal: 'Show original',
    peekOriginalTitle: 'Press and hold to compare with original photo',
    zoomOutAria: 'Zoom out',
    zoomResetTitle: 'Reset zoom to fit screen',
    zoomInAria: 'Zoom in',
    zoomToggleAria: 'Toggle 100% / Fit',
    zoomToggleTitle: 'Toggle Fit / 200% zoom',
    emptyTitle: 'Drop your photographs here',
    emptyDescription:
      'Import multiple JPEG, PNG, or WebP files to apply batch presets and export without leaving your browser.',
    selectPhotos: 'Select photos',
    beforeLabel: 'Before',
    afterLabel: 'After',
    splitSliderAria: 'Before and After comparison slider',
    dragToPan: 'Drag to pan',
    dropTitle: 'Drop photos to add them to the batch queue',
    dropSubtitle: 'JPEG, PNG, or WebP · Local processing',
    originalNoPreset: 'Original without preset',
    noActivePhoto: 'No active photo',
    processing: 'Processing...',
  },
  adjustments: {
    doubleClickReset: 'Double-click to reset',
    intensityWithPreset: 'Intensity · {name}',
    noActivePreset: 'No active preset',
    presetIntensityAria: 'Preset intensity',
    savePreset: 'Save preset',
    clearAdjustments: 'Clear edits',
    clearAdjustmentsTitle: 'Reset manual adjustments to zero',
    presetNamePlaceholder: 'Preset name...',
    confirmSaveAria: 'Confirm save preset',
    cancel: 'Cancel',
    sections: {
      whiteBalanceLight: 'White Balance & Light',
      presenceColor: 'Presence & Color',
      toneCurve: 'Tone Curve',
      hslMixer: 'HSL Mixer',
      splitToning: 'Split Toning',
      grainVignette: 'Film Grain & Vignette',
    },
    sliders: {
      temperature: 'Temperature',
      tint: 'Tint',
      exposure: 'Exposure',
      contrast: 'Contrast',
      highlights: 'Highlights',
      shadows: 'Shadows',
      whites: 'Whites',
      blacks: 'Blacks',
      clarity: 'Clarity',
      dehaze: 'Dehaze',
      vibrance: 'Vibrance',
      saturation: 'Saturation',
      bwToggle: 'Black & White (B&W)',
      hlHue: 'Highlights · Hue',
      hlSat: 'Highlights · Saturation',
      shHue: 'Shadows · Hue',
      shSat: 'Shadows · Saturation',
      grainAmount: 'Grain · Amount',
      grainSize: 'Grain · Size',
      grainRoughness: 'Grain · Roughness',
      vignetteAmount: 'Vignette · Amount',
      vignetteMidpoint: 'Vignette · Midpoint',
      vignetteFeather: 'Vignette · Feather',
    },
  },
  histogram: {
    title: 'RGB Histogram',
    zones: 'Shadows · Midtones · Highlights',
    ariaLabel: 'Real-time RGB histogram',
  },
  toneCurve: {
    inOut: 'In {x} · Out {y}',
    blacksWhites: 'B: {blacks} · W: {whites}',
    resetTitle: 'Reset tone curve',
    reset: 'Reset',
    ariaLabel: 'Interactive tone curve editor',
    hint: 'Drag nodes · Click to add point · Double-click to remove',
  },
  hsl: {
    channels: {
      red: 'Red',
      orange: 'Orange',
      yellow: 'Yellow',
      green: 'Green',
      cyan: 'Cyan',
      blue: 'Blue',
      purple: 'Purple',
      magenta: 'Magenta',
    },
    channelAria: '{label} channel',
    resetChannel: 'Reset channel',
    hue: 'Hue',
    saturation: 'Saturation',
    luminance: 'Luminance',
  },
  filmstrip: {
    ariaLabel: 'Batch filmstrip',
    allTab: 'All ({count})',
    appliedTab: 'Applied ({count})',
    pendingTab: 'Pending ({count})',
    selectedSingular: '{count} selected',
    selectedPlural: '{count} selected',
    confirmClear: 'Confirm clear',
    cancel: 'Cancel',
    clearSession: 'Clear session',
    clearSessionTitle: 'Clear batch and wipe saved IndexedDB session',
    deselectAll: 'Deselect all',
    selectAll: 'Select all',
    applyToSelected: 'Apply to selected ({count})',
    selectForBatchAria: 'Select {name} for batch',
    removePhotoAria: 'Remove {name}',
    appliedStatus: 'Applied',
    pendingStatus: 'Pending',
    addPhotos: 'Add photos',
    includeCropLabel: 'Include crop',
    includeCropTitle: 'Include crop, aspect ratio, and rotation when syncing batch',
    croppedBadgeTitle: 'Active crop or transform',
  },
  crop: {
    sectionTitle: 'Crop & Transform',
    cropModeButton: 'Crop',
    cropModeTitle: 'Toggle interactive crop mode (shortcut R)',
    doneButton: 'Done',
    doneTitle: 'Finish cropping and return to preview (Enter)',
    resetCrop: 'Reset crop',
    resetCropTitle: 'Restore full original frame without changing color edits',
    aspectRatioLabel: 'Aspect ratio',
    lockAspectTitle: 'Lock aspect ratio',
    unlockAspectTitle: 'Unlock aspect ratio (freeform)',
    swapOrientationTitle: 'Swap orientation (landscape / portrait)',
    customWidthAria: 'Custom aspect width',
    customHeightAria: 'Custom aspect height',
    transformLabel: 'Rotate & flip',
    rotateLeftTitle: 'Rotate 90° counter-clockwise',
    rotateRightTitle: 'Rotate 90° clockwise',
    flipHorizontalTitle: 'Flip horizontally (mirror)',
    flipVerticalTitle: 'Flip vertically',
    straightenLabel: 'Straighten',
    gridLabel: 'Grid',
    gridAria: 'Composition grid overlay',
    outputDimensions: '{w} × {h} px',
    dragHint: 'Drag corners or edges · Enter to finish · Esc to exit',
    includeInBatchLabel: 'Include crop on batch sync',
    includeInBatchHint: 'Centers aspect ratio & rotation cleanly on each target photo',
    aspects: {
      original: 'Original',
      free: 'Freeform',
      '1:1': '1:1 (Square)',
      '4:5': '4:5 (IG Portrait)',
      '3:4': '3:4 (Portrait)',
      '2:3': '2:3 (35mm Portrait)',
      '5:4': '5:4 (Editorial)',
      '4:3': '4:3 (Classic)',
      '3:2': '3:2 (35mm)',
      '16:9': '16:9 (Widescreen)',
      '9:16': '9:16 (Story / Reel)',
      '21:9': '21:9 (Cinemascope)',
      custom: 'Custom',
    },
    grids: {
      thirds: 'Thirds',
      golden: 'Golden',
      diagonal: 'Diagonal',
      none: 'None',
    },
  },
  exportModal: {
    title: 'Full-Resolution Batch Export',
    subtitle: 'Parallel background processing · {count} active Web Workers',
    closeAria: 'Close export dialog',
    scopeLabel: 'Batch scope',
    allBatch: 'Entire batch',
    selectedOnly: 'Selected only',
    photoSingular: 'photo',
    photoPlural: 'photos',
    formatLabel: 'Output format',
    formatNotes: {
      'image/jpeg': 'Lightweight · Best for batches',
      'image/webp': 'High web compression',
      'image/png': 'Lossless',
    },
    pngCompression: 'PNG Compression',
    quality: 'Quality',
    lossless: 'Lossless',
    exportQualityAria: 'Export quality',
    scaleLabel: 'Output scale',
    scaleOptions: {
      original: 'Original (100%)',
      '75': '75% resolution',
      '50': '50% resolution',
      max2048: 'Long edge max 2048 px',
      max1080: 'Long edge max 1080 px',
    },
    prefixLabel: 'Filename prefix',
    prefixPlaceholder: 'e.g. Editorial_',
    examplePrefix: 'Example: {filename}',
    sampleFileFallback: 'session_photo.jpg',
    destinationLabel: 'Download method',
    zipTitle: '.ZIP Archive',
    zipSubtitle: 'Single ready-to-deliver package',
    folderTitle: 'Local folder',
    folderApi: 'File System Access API',
    folderFallback: 'Auto-fallback to .ZIP inside iframe',
    doneMessage: 'Batch exported ({count} photos)',
    defaultError: 'Error during export',
    defaultProcessing: 'Processing in Web Workers...',
    completedOf: '{completed} / {total} completed',
    phasePackaging: 'Packaging ZIP',
    phaseSaving: 'Saving files',
    phaseRendering: 'Rendering in Web Workers',
    phaseDone: 'Completed',
    cancelExport: 'Cancel export',
    close: 'Close',
    exportAction: 'Export {count} {unit}',
  },
  aboutModal: {
    subtitle: '100% local batch photo editor · WebGL + Web Workers',
    closeAria: 'Close about dialog',
    privacyNote:
      'All processing runs locally in your browser (WebGL, Web Workers, and IndexedDB). Your photos are never uploaded to any server.',
    createdBy: 'Created by',
    licenseLabel: 'License & Attribution',
    licenseDescription:
      'Open-source software licensed under Apache License 2.0. You are free to use, modify, and distribute it (including commercially) while preserving the copyright and NOTICE attribution.',
    viewLicense: 'View LICENSE',
    viewNotice: 'View NOTICE',
    citationLabel: 'Cite this project',
    copyCitation: 'Copy citation',
    copied: 'Copied',
    close: 'Close',
  },
  exportRuntime: {
    readSourceFailed: 'Could not read source file for {name}',
    noSelectedPhotos: 'No photos selected to export.',
    packagingZip: 'Packaging .ZIP archive...',
    zipFileUnit: 'photos',
  },
  toasts: {
    restoringSession: 'Restoring saved session...',
    sessionRestoredOne: 'Session restored (1 photo)',
    sessionRestoredMany: 'Session restored ({count} photos)',
    invalidImageFiles: 'Select valid image files (JPEG, PNG, or WebP).',
    localStorageFull: 'Local storage full: current session will remain in memory.',
    importedOne: 'Imported: {name}',
    importedMany: '{count} photos added to batch',
    loadSomeFailed: 'Some images could not be loaded.',
    manualReset: 'Manual adjustments reset',
    photoReset: 'Photo reset to original',
    appliedToAll: 'Adjustments applied to entire batch ({count} photos)',
    appliedToAllWithCrop: 'Adjustments and crop applied to entire batch ({count} photos)',
    presetAppliedToBatch: '"{name}" applied to entire batch ({count} photos)',
    appliedToSelected: 'Adjustments applied to {count} selected photos',
    appliedToSelectedWithCrop: 'Adjustments and crop applied to {count} selected photos',
    cropReset: 'Crop reset to original frame',
    customPresetSubtitle: 'Custom preset',
    customPresetDescription: 'User recipe saved from the adjustment panel.',
    presetSaved: 'Preset saved: "{name}"',
    presetDeleted: 'Custom preset deleted',
    presetsExported: 'Custom presets exported as JSON',
    presetsImported: '{count} presets imported',
    invalidJsonPresets: 'The JSON file does not contain valid presets.',
    sessionCleared: 'Local session cleared',
    exportedToFolder: '{count} photos saved to local folder',
    exportedToZip: 'ZIP archive downloaded with {count} photos',
    unexpectedExportError: 'Unexpected error while exporting batch.',
    customPresetsFilename: 'LumaBatch_MyPresets.json',
  },
};

export const TRANSLATIONS: Record<Locale, TranslationDictionary> = {
  es: ES_TRANSLATIONS,
  en: EN_TRANSLATIONS,
};

export function detectBrowserLocale(): Locale {
  if (typeof navigator === 'undefined') return 'en';
  const candidates: string[] = [];
  if (Array.isArray(navigator.languages)) {
    candidates.push(...navigator.languages);
  }
  if (navigator.language) {
    candidates.push(navigator.language);
  }
  for (const raw of candidates) {
    const base = raw.toLowerCase().split('-')[0];
    if (base === 'es') return 'es';
    if (base === 'en') return 'en';
  }
  return 'en';
}
