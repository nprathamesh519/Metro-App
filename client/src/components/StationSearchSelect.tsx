import { useMemo, useState } from 'react';
import { Mic, Search, Square, X } from 'lucide-react';
import type { TransitStation } from '@shared/types';
import { usePreferences } from '@/context/PreferencesContext';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import {
  findMatchingStationFromSpeech,
  stationMatchesQuery,
} from '@/utils/stationVoiceMatcher';

interface StationSearchSelectProps {
  id: string;
  label: string;
  stations: TransitStation[];
  value: string;
  onChange: (stationId: string) => void;
  disabled?: boolean;
  defaultSearchOpen?: boolean;
  placeholder?: string;
}

export function StationSearchSelect({
  id,
  label,
  stations,
  value,
  onChange,
  disabled = false,
  defaultSearchOpen = false,
  placeholder,
}: StationSearchSelectProps) {
  const { preferences, t } = usePreferences();
  const speechRec = useSpeechRecognition(preferences.language);
  const [showFilter, setShowFilter] = useState(defaultSearchOpen);
  const [query, setQuery] = useState('');
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);

  const trimmedQuery = query.trim();

  const matchingStations = useMemo(() => {
    if (!trimmedQuery) {
      return stations;
    }
    return stations.filter((s) => stationMatchesQuery(s, trimmedQuery));
  }, [stations, trimmedQuery]);

  const selectOptions = useMemo(() => {
    if (!trimmedQuery) {
      return stations;
    }
    return stations.filter((s) => s.stationId === value || stationMatchesQuery(s, trimmedQuery));
  }, [stations, trimmedQuery, value]);

  const selectedStation = stations.find((s) => s.stationId === value);

  const handleSelectQuickMatch = (stationId: string) => {
    onChange(stationId);
    setQuery('');
    setVoiceFeedback(null);
  };

  const handleVoicePick = () => {
    if (speechRec.listening) {
      speechRec.stopListening();
      return;
    }
    setVoiceFeedback(null);
    speechRec.startListening(
      (transcript) => {
        const matched = findMatchingStationFromSpeech(transcript, stations);
        if (matched) {
          onChange(matched.stationId);
          setQuery('');
          setVoiceFeedback(`${t.voiceSearch.heardPrefix}: "${transcript}" → ${matched.name}`);
        } else {
          setVoiceFeedback(
            `${t.voiceSearch.heardPrefix}: "${transcript}" — ${t.voiceSearch.noMatchError}`,
          );
        }
      },
      (code) => {
        if (code === 'unsupported') {
          setVoiceFeedback(t.voiceSearch.unsupportedError);
        } else if (code === 'not-allowed' || code === 'service-not-allowed') {
          setVoiceFeedback(t.voiceSearch.micDeniedError);
        } else {
          setVoiceFeedback(t.voiceSearch.noMatchError);
        }
      },
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={`${id}-select`} className="block text-sm font-semibold text-slate-800">
          {label}
        </label>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={disabled}
            onClick={handleVoicePick}
            aria-label={`${label} ${t.voiceSearch.speakStationBtn}`}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
              speechRec.listening
                ? 'border-[#EA4335] bg-[#EA4335] text-white animate-pulse'
                : 'border-[#0F766E]/35 bg-[#0F766E]/8 text-[#0F766E] hover:bg-[#0F766E]/15'
            }`}
          >
            {speechRec.listening ? (
              <Square className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Mic className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{t.voiceSearch.speakStationBtn}</span>
          </button>

          {!defaultSearchOpen && (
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
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#0F766E] hover:bg-[#0F766E]/8"
            >
              {showFilter ? (
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{t.transit.searchPlaceholder}</span>
            </button>
          )}
        </div>
      </div>

      {voiceFeedback && (
        <p className="text-xs font-medium text-[#0F766E]" role="status">
          {voiceFeedback}
        </p>
      )}

      {(defaultSearchOpen || showFilter) && (
        <div id={`${id}-search-wrap`} className="space-y-1.5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id={`${id}-search`}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && matchingStations.length > 0) {
                  e.preventDefault();
                  handleSelectQuickMatch(matchingStations[0].stationId);
                }
              }}
              disabled={disabled}
              aria-label={`${label} ${t.transit.searchInputPlaceholder}`}
              placeholder={t.transit.searchInputPlaceholder}
              className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50/70 py-1.5 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F766E] focus:bg-white"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {trimmedQuery && (
            <div className="flex flex-wrap gap-1.5">
              {matchingStations.length === 0 ? (
                <span className="text-xs font-medium text-[#991B1B]">
                  {t.transit.noStationsMatch}
                </span>
              ) : (
                matchingStations.slice(0, 4).map((station) => (
                  <button
                    key={station.stationId}
                    type="button"
                    onClick={() => handleSelectQuickMatch(station.stationId)}
                    className={`min-h-[36px] rounded-xl border px-3 py-1 text-xs font-semibold transition-colors ${
                      value === station.stationId
                        ? 'border-[#0F766E] bg-[#0F766E] text-white'
                        : 'border-[#0F766E]/35 bg-[#0F766E]/8 text-[#0F766E] hover:bg-[#0F766E]/15'
                    }`}
                  >
                    {station.name}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}

      <select
        id={`${id}-select`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base font-medium text-slate-900 focus:border-[#0F766E]"
      >
        <option value="">{placeholder ?? `-- ${label} --`}</option>
        {selectOptions.length === 0 ? (
          <option value="" disabled>
            {t.transit.noStationsMatch}
          </option>
        ) : (
          selectOptions.map((s) => {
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
