import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Crop,
  Layers,
  Plus,
  Trash2,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { PhotoItem, PresetDefinition } from '../types/editor';
import { hasCropEdits } from '../utils/cropGeometry';

type StatusFilter = 'all' | 'applied' | 'pending';

interface FilmstripProps {
  photos: PhotoItem[];
  activePhotoId: string | null;
  presets: PresetDefinition[];
  syncIncludeCrop: boolean;
  onToggleSyncIncludeCrop: (include: boolean) => void;
  onSelectActive: (photoId: string) => void;
  onToggleSelection: (photoId: string) => void;
  onSelectAll: (select: boolean) => void;
  onApplyActiveToSelected: () => void;
  onRemovePhoto: (photoId: string) => void;
  onClearSession: () => void;
  onImportClick: () => void;
}

export const Filmstrip: React.FC<FilmstripProps> = ({
  photos,
  activePhotoId,
  presets,
  syncIncludeCrop,
  onToggleSyncIncludeCrop,
  onSelectActive,
  onToggleSelection,
  onSelectAll,
  onApplyActiveToSelected,
  onRemovePhoto,
  onClearSession,
  onImportClick,
}) => {
  const { t, fmt } = useI18n();
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [confirmingClear, setConfirmingClear] = useState(false);

  const presetNames = useMemo(
    () => new Map(presets.map((p) => [p.id, p.name])),
    [presets]
  );

  const selectedCount = useMemo(
    () => photos.filter((p) => p.selected).length,
    [photos]
  );
  const appliedCount = useMemo(
    () => photos.filter((p) => p.status === 'applied').length,
    [photos]
  );
  const pendingCount = photos.length - appliedCount;

  const visiblePhotos = useMemo(() => {
    if (filter === 'applied') return photos.filter((p) => p.status === 'applied');
    if (filter === 'pending') return photos.filter((p) => p.status === 'pending');
    return photos;
  }, [photos, filter]);

  const allSelected = photos.length > 0 && selectedCount === photos.length;

  return (
    <section
      aria-label={t.filmstrip.ariaLabel}
      className="h-[154px] shrink-0 bg-[#141619] border-t border-[#262A32] flex flex-col select-none"
    >
      {/* Filmstrip Header Controls */}
      <div className="h-9 px-4 border-b border-[#22262E] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-1">
            {(
              [
                { id: 'all', label: fmt(t.filmstrip.allTab, { count: photos.length }) },
                { id: 'applied', label: fmt(t.filmstrip.appliedTab, { count: appliedCount }) },
                { id: 'pending', label: fmt(t.filmstrip.pendingTab, { count: pendingCount }) },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors tabular-nums whitespace-nowrap cursor-pointer ${
                  filter === tab.id
                    ? 'bg-[#262B35] text-[#F3F4F6]'
                    : 'text-[#8C95A4] hover:text-[#D5DAE2]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="hidden md:inline text-[#323844]" aria-hidden="true">
            |
          </span>

          <span className="hidden md:inline text-[11px] text-[#7D8593] tabular-nums whitespace-nowrap">
            {fmt(
              selectedCount === 1
                ? t.filmstrip.selectedSingular
                : t.filmstrip.selectedPlural,
              { count: selectedCount }
            )}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {photos.length > 0 && (
            confirmingClear ? (
              <div className="inline-flex items-center gap-1.5 pr-1 border-r border-[#262A32]">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmingClear(false);
                    onClearSession();
                  }}
                  className="px-2 py-0.5 text-[11px] font-medium text-[#F87171] bg-[#2A1719] hover:bg-[#3A1E21] border border-[#4C2327] rounded whitespace-nowrap cursor-pointer"
                >
                  {t.filmstrip.confirmClear}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingClear(false)}
                  className="px-1.5 py-0.5 text-[11px] text-[#8C95A4] hover:text-white whitespace-nowrap cursor-pointer"
                >
                  {t.filmstrip.cancel}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingClear(true)}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] text-[#8C95A4] hover:text-[#F87171] transition-colors whitespace-nowrap cursor-pointer"
                title={t.filmstrip.clearSessionTitle}
              >
                <Trash2 className="w-3 h-3" />
                <span className="hidden sm:inline">{t.filmstrip.clearSession}</span>
              </button>
            )
          )}

          <button
            type="button"
            disabled={photos.length === 0}
            onClick={() => onSelectAll(!allSelected)}
            className="px-2 py-1 text-[11px] text-[#9AA2B1] hover:text-[#E6E8EC] disabled:opacity-40 whitespace-nowrap cursor-pointer"
          >
            {allSelected ? t.filmstrip.deselectAll : t.filmstrip.selectAll}
          </button>

          <label
            title={t.filmstrip.includeCropTitle}
            className="hidden sm:inline-flex items-center gap-1.5 px-2 py-1 text-[11px] text-[#9AA2B1] hover:text-[#E6E8EC] cursor-pointer whitespace-nowrap"
          >
            <input
              type="checkbox"
              checked={syncIncludeCrop}
              onChange={(e) => onToggleSyncIncludeCrop(e.target.checked)}
              className="accent-[#E5A93B] cursor-pointer"
            />
            <span>{t.filmstrip.includeCropLabel}</span>
          </label>

          <button
            type="button"
            disabled={!activePhotoId || selectedCount === 0}
            onClick={onApplyActiveToSelected}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-[#E5A93B] hover:bg-[#1E2229] disabled:opacity-40 rounded transition-colors whitespace-nowrap cursor-pointer"
          >
            <Layers className="w-3 h-3" />
            <span>{fmt(t.filmstrip.applyToSelected, { count: selectedCount })}</span>
          </button>
        </div>
      </div>

      {/* Horizontal Scrollable Thumbnails */}
      <div className="flex-1 px-4 py-2.5 flex items-center gap-3 overflow-x-auto studio-scroll">
        {visiblePhotos.map((item) => {
          const isActive = item.id === activePhotoId;
          const presetName = item.presetId ? presetNames.get(item.presetId) : null;

          return (
            <div
              key={item.id}
              onClick={() => onSelectActive(item.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectActive(item.id);
                }
              }}
              className={`group relative w-[134px] h-[94px] shrink-0 rounded-md border overflow-hidden flex flex-col transition-colors cursor-pointer ${
                isActive
                  ? 'border-[#E5A93B] bg-[#1D2026]'
                  : 'border-[#262A32] bg-[#101215] hover:border-[#3B4250]'
              }`}
            >
              {/* Thumbnail photo */}
              <div className="relative flex-1 bg-[#0A0B0D] overflow-hidden">
                <img
                  src={item.thumbnailUrl}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />

                {/* Top overlay controls: Multi-select checkbox & remove */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleSelection(item.id);
                  }}
                  aria-label={fmt(t.filmstrip.selectForBatchAria, { name: item.name })}
                  className={`absolute top-1.5 left-1.5 w-4 h-4 rounded-[3px] border flex items-center justify-center transition-colors cursor-pointer ${
                    item.selected
                      ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0D0E10]'
                      : 'bg-black/60 border-white/50 text-transparent hover:border-white'
                  }`}
                >
                  <Check className="w-3 h-3 stroke-[3]" />
                </button>

                {hasCropEdits(item.crop) && (
                  <span
                    title={t.filmstrip.croppedBadgeTitle}
                    className="absolute bottom-1.5 right-1.5 w-4 h-4 rounded bg-black/70 text-[#E5A93B] flex items-center justify-center pointer-events-none"
                  >
                    <Crop className="w-2.5 h-2.5" />
                  </span>
                )}

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemovePhoto(item.id);
                  }}
                  aria-label={fmt(t.filmstrip.removePhotoAria, { name: item.name })}
                  className="absolute top-1.5 right-1.5 w-5 h-5 rounded bg-black/65 text-[#C6CCD6] hover:text-[#EF4444] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>

              {/* Clean bottom metadata bar: Filename + Explicit Status label (Accessible icon + text) */}
              <div className="px-2 py-1 bg-[#14171C] border-t border-[#232730] flex items-center justify-between gap-1.5">
                <span
                  className="text-[10px] text-[#C6CCD6] truncate"
                  title={presetName ? `${item.name} · ${presetName}` : item.name}
                >
                  {item.name}
                </span>
                {item.status === 'applied' ? (
                  <span className="inline-flex items-center gap-0.5 text-[10px] text-[#22C55E] shrink-0">
                    <CheckCircle2 className="w-2.5 h-2.5" />
                    <span>{t.filmstrip.appliedStatus}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-0.5 text-[10px] text-[#D99B26] shrink-0">
                    <Clock className="w-2.5 h-2.5" />
                    <span>{t.filmstrip.pendingStatus}</span>
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {/* Add More Photos Tile */}
        <button
          type="button"
          onClick={onImportClick}
          className="w-[104px] h-[94px] shrink-0 rounded-md border border-dashed border-[#343A46] hover:border-[#E5A93B] bg-[#101215] hover:bg-[#171A20] flex flex-col items-center justify-center gap-1.5 text-[#8C95A4] hover:text-[#E5A93B] transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span className="text-[11px] font-medium">{t.filmstrip.addPhotos}</span>
        </button>
      </div>
    </section>
  );
};
