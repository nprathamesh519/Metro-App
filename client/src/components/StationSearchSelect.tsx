import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { TransitStation } from '@shared/types';
import { usePreferences } from '@/context/PreferencesContext';

interface StationSearchSelectProps {
  id: string;
  label: string;
  stations: TransitStation[];
  value: string;
  onChange: (stationId: string) => void;
  disabled?: boolean;
}

export function StationSearchSelect({
  id,
  label,
  stations,
  value,
  onChange,
  disabled = false,
}: StationSearchSelectProps) {
  const { t } = usePreferences();
  const [showFilter, setShowFilter] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return stations;
    }
    return stations.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.stationId.toLowerCase().includes(q) ||
        s.aliases.some((a) => a.toLowerCase().includes(q)) ||
        s.stationId === value,
    );
  }, [query, stations, value]);

  const selectedStation = stations.find((s) => s.stationId === value);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={`${id}-select`} className="block text-sm font-semibold text-slate-800">
          {label}
        </label>
        <button
          type="button"
          onClick={() => {
            if (showFilter) {
              setQuery('');
            }
            setShowFilter((prev) => !prev);
          }}
          aria-expanded={showFilter}
          aria-controls={`${id}-search-wrap`}
          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#0F766E] hover:bg-[#0F766E]/8"
        >
          {showFilter ? (
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{t.transit.searchPlaceholder}</span>
        </button>
      </div>

      {showFilter && (
        <div id={`${id}-search-wrap`} className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id={`${id}-search`}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={disabled}
            aria-label={`${label} ${t.transit.searchPlaceholder}`}
            placeholder={t.transit.searchPlaceholder}
            className="min-h-[40px] w-full rounded-xl border border-[#0F766E]/40 bg-white py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0F766E]"
          />
        </div>
      )}

      <select
        id={`${id}-select`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-[#0F766E]"
      >
        <option value="">-- {label} --</option>
        {filtered.length === 0 ? (
          <option value="" disabled>
            {t.transit.noStationsMatch}
          </option>
        ) : (
          filtered.map((s) => {
            const lineTags = s.lines.map((l) => (l === 'purple' ? 'Purple' : 'Aqua')).join(' + ');
            const statusTag =
              s.operationalStatus !== 'operational' ? ` [${t.transit.nonOperationalBadge}]` : '';
            const interchangeTag = s.isInterchange ? ` [${t.transit.interchangeBadge}]` : '';
            return (
              <option key={s.stationId} value={s.stationId}>
                {s.name} ({lineTags})
                {interchangeTag}
                {statusTag}
              </option>
            );
          })
        )}
      </select>

      {selectedStation && selectedStation.operationalStatus !== 'operational' && (
        <p className="text-xs font-medium text-[#991B1B]">
          {selectedStation.statusNote ?? t.transit.nonOperationalBadge}
        </p>
      )}
    </div>
  );
}
