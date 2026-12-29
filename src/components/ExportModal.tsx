import React, { useMemo } from 'react';
import {
  Archive,
  CheckCircle2,
  FolderOpen,
  X,
} from 'lucide-react';
import { imageWorkerPool } from '../engine/workerPool';
import { useI18n } from '../i18n/I18nContext';
import {
  BatchProgress,
  ExportConfig,
  ExportFormat,
  ExportScaleMode,
} from '../types/editor';
import {
  buildExportFileName,
  isFileSystemAccessAvailable,
} from '../utils/exportBatch';

interface ExportModalProps {
  isOpen: boolean;
  totalCount: number;
  selectedCount: number;
  sampleFileName: string;
  config: ExportConfig;
  progress: BatchProgress;
  onChangeConfig: (updater: (prev: ExportConfig) => ExportConfig) => void;
  onStartExport: () => void;
  onCancelExport: () => void;
  onClose: () => void;
}

const SCALE_KEYS: ExportScaleMode[] = ['original', '75', '50', 'max2048', 'max1080'];
const FORMAT_ITEMS: Array<{ value: ExportFormat; label: string }> = [
  { value: 'image/jpeg', label: 'JPEG' },
  { value: 'image/webp', label: 'WebP' },
  { value: 'image/png', label: 'PNG' },
];

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  totalCount,
  selectedCount,
  sampleFileName,
  config,
  progress,
  onChangeConfig,
  onStartExport,
  onCancelExport,
  onClose,
}) => {
  const { t, fmt } = useI18n();
  const fsAvailable = useMemo(() => isFileSystemAccessAvailable(), []);

  if (!isOpen) return null;

  const targetCount = config.scope === 'selected' ? selectedCount : totalCount;
  const previewFilename = buildExportFileName(
    sampleFileName || t.exportModal.sampleFileFallback,
    config.prefix,
    config.format,
    0
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="w-full max-w-lg bg-[#15171B] border border-[#2A2F38] rounded-xl shadow-[0_24px_64px_rgba(0,0,0,0.75)] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#252A33] flex items-center justify-between">
          <div>
            <h2
              id="export-modal-title"
              className="font-display text-sm font-semibold text-[#F3F4F6]"
            >
              {t.exportModal.title}
            </h2>
            <p className="text-xs text-[#8C95A4] mt-0.5 tabular-nums">
              {fmt(t.exportModal.subtitle, { count: imageWorkerPool.concurrency })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.exportModal.closeAria}
            className="p-1.5 text-[#8C95A4] hover:text-white rounded-md hover:bg-[#22262E] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5">
          {/* Scope */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-[#C6CCD6] block">
              {t.exportModal.scopeLabel}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={progress.running}
                onClick={() => onChangeConfig((c) => ({ ...c, scope: 'all' }))}
                className={`px-3 py-2 text-xs rounded-md border text-left transition-colors cursor-pointer disabled:opacity-50 ${
                  config.scope === 'all'
                    ? 'bg-[#1F232B] border-[#E5A93B] text-[#F3F4F6]'
                    : 'bg-[#101215] border-[#252A33] text-[#9AA2B1] hover:border-[#3A4150]'
                }`}
              >
                <div className="font-medium">{t.exportModal.allBatch}</div>
                <div className="font-mono text-[11px] text-[#7D8593] tabular-nums">
                  {totalCount}{' '}
                  {totalCount === 1
                    ? t.exportModal.photoSingular
                    : t.exportModal.photoPlural}
                </div>
              </button>
              <button
                type="button"
                disabled={progress.running || selectedCount === 0}
                onClick={() => onChangeConfig((c) => ({ ...c, scope: 'selected' }))}
                className={`px-3 py-2 text-xs rounded-md border text-left transition-colors cursor-pointer disabled:opacity-40 ${
                  config.scope === 'selected'
                    ? 'bg-[#1F232B] border-[#E5A93B] text-[#F3F4F6]'
                    : 'bg-[#101215] border-[#252A33] text-[#9AA2B1] hover:border-[#3A4150]'
                }`}
              >
                <div className="font-medium">{t.exportModal.selectedOnly}</div>
                <div className="font-mono text-[11px] text-[#7D8593] tabular-nums">
                  {selectedCount}{' '}
                  {selectedCount === 1
                    ? t.exportModal.photoSingular
                    : t.exportModal.photoPlural}
                </div>
              </button>
            </div>
          </div>

          {/* Format & Quality */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#C6CCD6] block">
                {t.exportModal.formatLabel}
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {FORMAT_ITEMS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={progress.running}
                    onClick={() =>
                      onChangeConfig((c) => ({ ...c, format: opt.value }))
                    }
                    className={`py-2 px-2 text-xs font-medium rounded-md border transition-colors cursor-pointer disabled:opacity-50 ${
                      config.format === opt.value
                        ? 'bg-[#1F232B] border-[#E5A93B] text-[#F3F4F6]'
                        : 'bg-[#101215] border-[#252A33] text-[#9AA2B1] hover:border-[#3A4150]'
                    }`}
                    title={t.exportModal.formatNotes[opt.value]}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#C6CCD6]">
                  {config.format === 'image/png'
                    ? t.exportModal.pngCompression
                    : t.exportModal.quality}
                </span>
                <span className="font-mono text-[#E5A93B] tabular-nums">
                  {config.format === 'image/png'
                    ? t.exportModal.lossless
                    : `${config.quality}%`}
                </span>
              </div>
              <input
                type="range"
                min={20}
                max={100}
                step={1}
                disabled={progress.running || config.format === 'image/png'}
                value={config.quality}
                onChange={(e) =>
                  onChangeConfig((c) => ({ ...c, quality: Number(e.target.value) }))
                }
                aria-label={t.exportModal.exportQualityAria}
                className="studio-slider disabled:opacity-35"
              />
            </div>
          </div>

          {/* Scale & Filename Prefix */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="export-scale-select"
                className="text-xs font-medium text-[#C6CCD6] block"
              >
                {t.exportModal.scaleLabel}
              </label>
              <select
                id="export-scale-select"
                disabled={progress.running}
                value={config.scaleMode}
                onChange={(e) =>
                  onChangeConfig((c) => ({
                    ...c,
                    scaleMode: e.target.value as ExportScaleMode,
                  }))
                }
                className="w-full bg-[#0D0E10] border border-[#282D37] focus:border-[#E5A93B] rounded-md px-2.5 py-2 text-xs text-[#E6E8EC] focus:outline-none disabled:opacity-50"
              >
                {SCALE_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {t.exportModal.scaleOptions[key]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="export-prefix-input"
                className="text-xs font-medium text-[#C6CCD6] block"
              >
                {t.exportModal.prefixLabel}
              </label>
              <input
                id="export-prefix-input"
                type="text"
                disabled={progress.running}
                value={config.prefix}
                onChange={(e) =>
                  onChangeConfig((c) => ({ ...c, prefix: e.target.value }))
                }
                placeholder={t.exportModal.prefixPlaceholder}
                maxLength={28}
                className="w-full bg-[#0D0E10] border border-[#282D37] focus:border-[#E5A93B] rounded-md px-2.5 py-2 text-xs text-[#E6E8EC] placeholder:text-[#626A77] focus:outline-none disabled:opacity-50"
              />
            </div>
          </div>

          <p className="text-[11px] text-[#7D8593] font-mono truncate">
            {fmt(t.exportModal.examplePrefix, { filename: previewFilename })}
          </p>

          {/* Destination: ZIP vs Local Folder */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-[#C6CCD6] block">
              {t.exportModal.destinationLabel}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={progress.running}
                onClick={() =>
                  onChangeConfig((c) => ({ ...c, destination: 'zip' }))
                }
                className={`p-3 rounded-md border text-left flex items-start gap-2.5 transition-colors cursor-pointer disabled:opacity-50 ${
                  config.destination === 'zip'
                    ? 'bg-[#1F232B] border-[#E5A93B] text-[#F3F4F6]'
                    : 'bg-[#101215] border-[#252A33] text-[#9AA2B1] hover:border-[#3A4150]'
                }`}
              >
                <Archive className="w-4 h-4 text-[#E5A93B] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-medium">{t.exportModal.zipTitle}</div>
                  <div className="text-[11px] text-[#7D8593]">
                    {t.exportModal.zipSubtitle}
                  </div>
                </div>
              </button>

              <button
                type="button"
                disabled={progress.running}
                onClick={() =>
                  onChangeConfig((c) => ({ ...c, destination: 'folder' }))
                }
                className={`p-3 rounded-md border text-left flex items-start gap-2.5 transition-colors cursor-pointer disabled:opacity-50 ${
                  config.destination === 'folder'
                    ? 'bg-[#1F232B] border-[#E5A93B] text-[#F3F4F6]'
                    : 'bg-[#101215] border-[#252A33] text-[#9AA2B1] hover:border-[#3A4150]'
                }`}
              >
                <FolderOpen className="w-4 h-4 text-[#E5A93B] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-medium">{t.exportModal.folderTitle}</div>
                  <div className="text-[11px] text-[#7D8593]">
                    {fsAvailable ? t.exportModal.folderApi : t.exportModal.folderFallback}
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Live Batch Progress Bar */}
          {(progress.running || progress.phase === 'done' || progress.phase === 'error') && (
            <div className="p-3.5 rounded-lg bg-[#0E1013] border border-[#252A33] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#DCE0E7] truncate pr-2 flex items-center gap-1.5">
                  {progress.phase === 'done' && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
                  )}
                  <span className="truncate">
                    {progress.phase === 'done'
                      ? fmt(t.exportModal.doneMessage, { count: progress.completed })
                      : progress.phase === 'error'
                        ? progress.errorMessage || t.exportModal.defaultError
                        : progress.currentFileName || t.exportModal.defaultProcessing}
                  </span>
                </span>
                <span className="font-mono text-xs text-[#E5A93B] tabular-nums shrink-0">
                  {progress.percentage}%
                </span>
              </div>

              <div className="w-full h-2 bg-[#1D2129] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-[width] duration-150 ${
                    progress.phase === 'done'
                      ? 'bg-[#22C55E]'
                      : progress.phase === 'error'
                        ? 'bg-[#EF4444]'
                        : 'bg-[#E5A93B]'
                  }`}
                  style={{ width: `${progress.percentage}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#7D8593] font-mono tabular-nums">
                <span>
                  {fmt(t.exportModal.completedOf, {
                    completed: progress.completed,
                    total: progress.total,
                  })}
                </span>
                <span>
                  {progress.phase === 'packaging'
                    ? t.exportModal.phasePackaging
                    : progress.phase === 'saving'
                      ? t.exportModal.phaseSaving
                      : progress.phase === 'rendering'
                        ? t.exportModal.phaseRendering
                        : progress.phase === 'done'
                          ? t.exportModal.phaseDone
                          : ''}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-[#252A33] bg-[#111316] flex items-center justify-end gap-2.5">
          {progress.running ? (
            <button
              type="button"
              onClick={onCancelExport}
              className="px-4 py-2 text-xs font-medium text-[#F87171] hover:bg-[#2A1719] border border-[#4C2327] rounded-md transition-colors cursor-pointer"
            >
              {t.exportModal.cancelExport}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-[#A4ACB9] hover:text-white transition-colors cursor-pointer"
              >
                {t.exportModal.close}
              </button>
              <button
                type="button"
                disabled={targetCount === 0}
                onClick={onStartExport}
                className="px-4 py-2 text-xs font-semibold text-[#0D0E10] bg-[#E5A93B] hover:bg-[#F0B94E] disabled:opacity-40 rounded-md transition-colors cursor-pointer"
              >
                {fmt(t.exportModal.exportAction, {
                  count: targetCount,
                  unit:
                    targetCount === 1
                      ? t.exportModal.photoSingular
                      : t.exportModal.photoPlural,
                })}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
