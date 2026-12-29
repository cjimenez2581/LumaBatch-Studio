import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  Layers,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { PRESET_CATEGORIES } from '../presets';
import { PresetCategory, PresetDefinition } from '../types/editor';

interface PresetPanelProps {
  presets: PresetDefinition[];
  activePresetId: string | null;
  selectedCategory: PresetCategory | 'all';
  previewMap: Record<string, string>;
  isGeneratingPreviews: boolean;
  hasActivePhoto: boolean;
  onSelectCategory: (category: PresetCategory | 'all') => void;
  onSelectPreset: (presetId: string | null) => void;
  onApplyPresetToBatch: (presetId: string) => void;
  onDeleteCustomPreset: (presetId: string) => void;
  onExportCustomPresets: () => void;
  onImportCustomPresets: (file: File) => void;
}

export const PresetPanel: React.FC<PresetPanelProps> = React.memo(({
  presets,
  activePresetId,
  selectedCategory,
  previewMap,
  isGeneratingPreviews,
  hasActivePhoto,
  onSelectCategory,
  onSelectPreset,
  onApplyPresetToBatch,
  onDeleteCustomPreset,
  onExportCustomPresets,
  onImportCustomPresets,
}) => {
  const { t, fmt, getPresetSubtitle } = useI18n();
  const [search, setSearch] = useState('');
  const importInputRef = useRef<HTMLInputElement>(null);

  const activePresetCategory = useMemo<PresetCategory | null>(() => {
    if (!activePresetId) return null;
    const found = presets.find((p) => p.id === activePresetId);
    return found ? found.category : null;
  }, [activePresetId, presets]);

  // All categories start collapsed except the one containing the active preset
  const [expandedCategories, setExpandedCategories] = useState<Set<PresetCategory>>(
    () => (activePresetCategory ? new Set([activePresetCategory]) : new Set())
  );

  // Sync collapsed state whenever active preset changes to another category
  useEffect(() => {
    if (activePresetCategory) {
      setExpandedCategories(new Set([activePresetCategory]));
    } else {
      setExpandedCategories(new Set());
    }
  }, [activePresetCategory]);

  const toggleCategory = (category: PresetCategory) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: presets.length };
    for (const p of presets) {
      counts[p.category] = (counts[p.category] ?? 0) + 1;
    }
    return counts;
  }, [presets]);

  const customCount = categoryCounts.custom ?? 0;

  const filteredPresets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return presets.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (!q) return true;
      const localizedSubtitle = getPresetSubtitle(p.id, p.subtitle);
      return (
        p.name.toLowerCase().includes(q) ||
        localizedSubtitle.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [presets, selectedCategory, search, getPresetSubtitle]);

  const groupedPresets = useMemo(() => {
    const order: PresetCategory[] = [
      'underwater',
      'boudoir',
      'film',
      'lifestyle',
      'wedding',
      'night',
      'landscape',
      'food',
      'architecture',
      'custom',
    ];
    return order
      .map((cat) => ({
        category: cat,
        title: t.presetPanel.categories[cat],
        items: filteredPresets.filter((p) => p.category === cat),
      }))
      .filter((g) => g.items.length > 0);
  }, [filteredPresets, t.presetPanel.categories]);

  const forceExpandAll = search.trim().length > 0 || selectedCategory !== 'all';

  return (
    <aside className="w-[272px] xl:w-[292px] shrink-0 bg-[#141619] border-r border-[#262A32] flex flex-col min-h-0 select-none">
      {/* Header & Search */}
      <div className="p-3.5 border-b border-[#262A32] space-y-2.5 shrink-0">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xs font-semibold text-[#E6E8EC] tracking-wide">
            {t.presetPanel.catalogTitle}
          </h2>
          <span className="font-mono text-[11px] text-[#7D8593] tabular-nums">
            {presets.length}
          </span>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#737B89] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.presetPanel.searchPlaceholder}
            aria-label={t.presetPanel.searchAria}
            className="w-full bg-[#0D0E10] border border-[#262A32] focus:border-[#E5A93B] rounded-md pl-8 pr-7 py-1.5 text-xs text-[#E6E8EC] placeholder:text-[#666E7C] focus:outline-none transition-colors"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label={t.presetPanel.clearSearchAria}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#737B89] hover:text-[#E6E8EC] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Compact Category Dropdown with Live Counts */}
        <div className="relative">
          <select
            value={selectedCategory}
            onChange={(e) =>
              onSelectCategory(e.target.value as PresetCategory | 'all')
            }
            aria-label={t.presetPanel.filterCategoryAria}
            className="w-full appearance-none bg-[#0D0E10] border border-[#262A32] hover:border-[#3A4150] focus:border-[#E5A93B] rounded-md pl-2.5 pr-8 py-1.5 text-xs font-medium text-[#E6E8EC] focus:outline-none transition-colors cursor-pointer tabular-nums"
          >
            {PRESET_CATEGORIES.map((cat) => {
              const count = categoryCounts[cat.id] ?? 0;
              return (
                <option key={cat.id} value={cat.id}>
                  {t.presetPanel.categories[cat.id]} ({count})
                </option>
              );
            })}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-[#7D8593] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* Preset Cards List with Collapsible Categories */}
      <div className="flex-1 overflow-y-auto studio-scroll p-3 space-y-2.5">
        {/* Original / No preset option */}
        <button
          type="button"
          onClick={() => onSelectPreset(null)}
          disabled={!hasActivePhoto}
          className={`w-full text-left px-3 py-2 rounded-md border transition-colors flex items-center justify-between cursor-pointer disabled:opacity-40 ${
            activePresetId === null
              ? 'bg-[#1D2026] border-[#E5A93B] text-[#F3F4F6]'
              : 'bg-[#101215] border-[#232730] text-[#9AA2B1] hover:border-[#343B47] hover:text-[#E6E8EC]'
          }`}
        >
          <span className="text-xs font-medium">{t.presetPanel.originalNoPreset}</span>
          {activePresetId === null && <Check className="w-3.5 h-3.5 text-[#E5A93B]" />}
        </button>

        {selectedCategory === 'custom' && (
          <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#232730]">
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 text-[11px] text-[#9AA2B1] hover:text-[#E6E8EC] cursor-pointer"
            >
              <Upload className="w-3 h-3" />
              <span>{t.presetPanel.importJson}</span>
            </button>
            <button
              type="button"
              onClick={onExportCustomPresets}
              disabled={customCount === 0}
              className="inline-flex items-center gap-1.5 text-[11px] text-[#9AA2B1] hover:text-[#E6E8EC] disabled:opacity-40 cursor-pointer"
            >
              <Download className="w-3 h-3" />
              <span>{t.presetPanel.exportJson}</span>
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportCustomPresets(file);
                  e.target.value = '';
                }
              }}
            />
          </div>
        )}

        {groupedPresets.length === 0 ? (
          <div className="py-8 text-center space-y-1.5">
            <p className="text-xs text-[#8C95A4]">
              {selectedCategory === 'custom'
                ? t.presetPanel.emptyCustom
                : t.presetPanel.emptySearch}
            </p>
            {selectedCategory === 'custom' && (
              <p className="text-[11px] text-[#666E7C]">
                {t.presetPanel.emptyCustomHint}
              </p>
            )}
          </div>
        ) : (
          groupedPresets.map((group) => {
            const hasSelectedPreset = activePresetCategory === group.category;
            const isExpanded =
              forceExpandAll || expandedCategories.has(group.category);

            return (
              <section
                key={group.category}
                className="border-b border-[#22262E] pb-2 last:border-b-0"
              >
                <button
                  type="button"
                  onClick={() => toggleCategory(group.category)}
                  aria-expanded={isExpanded}
                  className="w-full py-1.5 px-1.5 rounded flex items-center justify-between gap-2 text-left hover:bg-[#1B1E24] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    {isExpanded ? (
                      <ChevronDown className="w-3.5 h-3.5 text-[#8C95A4] shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-[#737B89] shrink-0" />
                    )}
                    <h3
                      className={`text-[11px] font-semibold tracking-wide truncate ${
                        hasSelectedPreset ? 'text-[#E5A93B]' : 'text-[#C6CCD6]'
                      }`}
                    >
                      {group.title}
                    </h3>
                  </div>
                  <span className="font-mono text-[10px] text-[#737B89] tabular-nums shrink-0">
                    {hasSelectedPreset
                      ? `${t.presetPanel.activeTag} · ${group.items.length}`
                      : group.items.length}
                  </span>
                </button>

                {isExpanded && (
                  <div className="space-y-2 pt-2">
                    {group.items.map((preset) => {
                      const isActive = activePresetId === preset.id;
                      const thumbSrc = previewMap[preset.id];
                      const subtitle = getPresetSubtitle(preset.id, preset.subtitle);

                      return (
                        <div
                          key={preset.id}
                          className={`group rounded-md border overflow-hidden transition-colors ${
                            isActive
                              ? 'bg-[#1D2026] border-[#E5A93B]'
                              : 'bg-[#111316] border-[#232730] hover:border-[#373E4B]'
                          }`}
                        >
                          <button
                            type="button"
                            disabled={!hasActivePhoto}
                            onClick={() => onSelectPreset(preset.id)}
                            className="w-full text-left flex items-stretch disabled:opacity-50 cursor-pointer focus-visible:outline-none"
                          >
                            {/* Live rendered preview thumbnail */}
                            <div className="w-[74px] h-[56px] shrink-0 bg-[#0B0C0E] relative overflow-hidden">
                              {thumbSrc ? (
                                <img
                                  src={thumbSrc}
                                  alt={fmt(t.presetPanel.previewAlt, { name: preset.name })}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div
                                  className={`w-full h-full bg-[#181B20] ${
                                    isGeneratingPreviews ? 'animate-pulse' : ''
                                  }`}
                                />
                              )}
                              {preset.number !== undefined && (
                                <span className="absolute bottom-0.5 left-1 font-mono text-[10px] text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] tabular-nums">
                                  {String(preset.number).padStart(2, '0')}
                                </span>
                              )}
                            </div>

                            {/* Metadata (Zero pills: crisp typography + hairline separators) */}
                            <div className="flex-1 min-w-0 px-2.5 py-1.5 flex flex-col justify-center">
                              <div className="flex items-center justify-between gap-1">
                                <span
                                  className={`text-xs font-medium truncate ${
                                    isActive ? 'text-[#F8FAFC]' : 'text-[#DCE0E7]'
                                  }`}
                                >
                                  {preset.name}
                                </span>
                                {isActive && (
                                  <Check className="w-3.5 h-3.5 text-[#E5A93B] shrink-0" />
                                )}
                              </div>
                              <p className="text-[11px] text-[#7D8593] truncate mt-0.5">
                                {preset.featured ? (
                                  <span className="text-[#E5A93B] font-medium">
                                    {t.presetPanel.referenceTag} ·{' '}
                                  </span>
                                ) : null}
                                {subtitle}
                              </p>
                            </div>
                          </button>

                          {/* Contextual footer row on active or hovered preset */}
                          {(isActive || preset.isCustom) && (
                            <div className="px-2.5 py-1.5 bg-[#16191E] border-t border-[#232730] flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => onApplyPresetToBatch(preset.id)}
                                className="inline-flex items-center gap-1 text-[11px] text-[#C6CCD6] hover:text-[#E5A93B] transition-colors cursor-pointer"
                              >
                                <Layers className="w-3 h-3" />
                                <span>{t.presetPanel.applyToBatch}</span>
                              </button>
                              {preset.isCustom && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteCustomPreset(preset.id)}
                                  aria-label={fmt(t.presetPanel.deletePresetAria, {
                                    name: preset.name,
                                  })}
                                  className="text-[#7D8593] hover:text-[#EF4444] transition-colors cursor-pointer p-0.5"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })
        )}
      </div>
    </aside>
  );
});
