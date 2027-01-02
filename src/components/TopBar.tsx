import React from 'react';
import {
  Download,
  Globe,
  Info,
  Layers,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { BatchProgress } from '../types/editor';

interface TopBarProps {
  photoCount: number;
  appliedCount: number;
  hasActivePhoto: boolean;
  batchProgress: BatchProgress;
  onImportClick: () => void;
  onApplyToAll: () => void;
  onResetActive: () => void;
  onOpenExport: () => void;
  onOpenAbout: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  photoCount,
  appliedCount,
  hasActivePhoto,
  batchProgress,
  onImportClick,
  onApplyToAll,
  onResetActive,
  onOpenExport,
  onOpenAbout,
}) => {
  const { locale, toggleLocale, t } = useI18n();

  return (
    <header className="h-13 shrink-0 bg-[#141619] border-b border-[#262A32] px-4 lg:px-5 flex items-center justify-between gap-6 select-none z-20">
      {/* Zone 1: Brand wordmark */}
      <div className="flex items-center gap-4 min-w-0 shrink-0">
        <span className="font-display text-[15px] font-semibold tracking-tight text-[#F3F4F6] whitespace-nowrap shrink-0">
          {t.app.brand}
        </span>
        <span className="hidden xl:inline-block text-xs text-[#7D8593] tabular-nums whitespace-nowrap">
          {photoCount} {photoCount === 1 ? t.topBar.photoSingular : t.topBar.photoPlural} ·{' '}
          {appliedCount}{' '}
          {appliedCount === 1 ? t.topBar.appliedSingular : t.topBar.appliedPlural}
        </span>
      </div>

      {/* Zone 2: Clean single-line action links / controls */}
      <nav
        aria-label={t.topBar.batchActionsAria}
        className="flex items-center gap-1 sm:gap-2 overflow-x-auto"
      >
        <button
          type="button"
          onClick={onImportClick}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-[#D5DAE2] hover:text-white hover:bg-[#1E2229] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E5A93B]"
        >
          <Upload className="w-3.5 h-3.5 text-[#9AA2B1]" />
          <span>{t.topBar.importPhotos}</span>
        </button>

        <button
          type="button"
          onClick={onApplyToAll}
          disabled={!hasActivePhoto || photoCount === 0}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-[#D5DAE2] hover:text-white hover:bg-[#1E2229] disabled:opacity-40 disabled:pointer-events-none rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E5A93B]"
          title={t.topBar.applyToAllTitle}
        >
          <Layers className="w-3.5 h-3.5 text-[#E5A93B]" />
          <span>{t.topBar.applyToAll}</span>
        </button>

        <button
          type="button"
          onClick={onResetActive}
          disabled={!hasActivePhoto}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-[#9AA2B1] hover:text-[#E6E8EC] hover:bg-[#1E2229] disabled:opacity-40 disabled:pointer-events-none rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E5A93B]"
          title={t.topBar.resetTitle}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{t.topBar.reset}</span>
        </button>
      </nav>

      {/* Zone 3: Locale switch & Primary Export CTA */}
      <div className="flex items-center gap-2.5 shrink-0">
        {batchProgress.running && (
          <div className="hidden md:flex items-center gap-2.5 text-xs text-[#C6CCD6] tabular-nums">
            <div className="w-24 h-1.5 bg-[#232730] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#E5A93B] transition-[width] duration-150"
                style={{ width: `${batchProgress.percentage}%` }}
              />
            </div>
            <span className="font-mono text-[11px]">{batchProgress.percentage}%</span>
          </div>
        )}

        <button
          type="button"
          onClick={onOpenAbout}
          aria-label={t.topBar.aboutAria}
          title={t.topBar.aboutTitle}
          className="inline-flex items-center justify-center p-1.5 text-[#9AA2B1] hover:text-[#F3F4F6] hover:bg-[#1E2229] border border-[#262A32] rounded-md transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E5A93B]"
        >
          <Info className="w-3.5 h-3.5 text-[#7D8593]" />
        </button>

        <button
          type="button"
          onClick={toggleLocale}
          aria-label={t.topBar.languageSwitchAria}
          title={t.topBar.languageSwitchTitle}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-mono font-medium uppercase text-[#9AA2B1] hover:text-[#F3F4F6] hover:bg-[#1E2229] border border-[#262A32] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E5A93B]"
        >
          <Globe className="w-3.5 h-3.5 text-[#7D8593]" />
          <span>{locale}</span>
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          disabled={photoCount === 0}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0D0E10] bg-[#E5A93B] hover:bg-[#F0B94E] disabled:opacity-40 disabled:pointer-events-none rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#141619]"
        >
          <Download className="w-3.5 h-3.5 stroke-[2.2]" />
          <span>{batchProgress.running ? t.topBar.batchProgress : t.topBar.exportBatch}</span>
        </button>
      </div>
    </header>
  );
};
