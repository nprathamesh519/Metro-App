import { useEffect, useState } from 'react';
import {
  Accessibility,
  AlertTriangle,
  Bot,
  Camera,
  CreditCard,
  MapPin,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type {
  IndoorNodeType,
  IndoorRouteResult,
  StationIndoorMap,
} from '@shared/indoorTypes';
import { usePreferences } from '@/context/PreferencesContext';

interface IndoorMapCanvasProps {
  mapData: StationIndoorMap;
  route: IndoorRouteResult | null;
  startLocationId: string;
  destinationLocationId: string;
  activeStepNodeId?: string | null;
  onSelectLocation?: (locationId: string) => void;
}

const NODE_BADGE: Record<
  IndoorNodeType,
  { short: string; bg: string; stroke: string }
> = {
  entrance: { short: 'IN', bg: '#0F766E', stroke: '#115E59' },
  exit: { short: 'EX', bg: '#0D9488', stroke: '#0F766E' },
  ticket_counter: { short: 'TK', bg: '#2563EB', stroke: '#1D4ED8' },
  platform: { short: 'PF', bg: '#7C3AED', stroke: '#5B21B6' },
  lift: { short: 'LF', bg: '#16A34A', stroke: '#15803D' },
  escalator: { short: 'ES', bg: '#0284C7', stroke: '#0369A1' },
  stairs: { short: 'ST', bg: '#D97706', stroke: '#B45309' },
  help_desk: { short: 'HD', bg: '#9333EA', stroke: '#7E22CE' },
  toilet: { short: 'WC', bg: '#475569', stroke: '#334155' },
  interchange_area: { short: 'IC', bg: '#6D28D9', stroke: '#4C1D95' },
  concourse: { short: 'CN', bg: '#64748B', stroke: '#475569' },
  corridor: { short: 'CR', bg: '#94A3B8', stroke: '#64748B' },
};

export function IndoorMapCanvas({
  mapData,
  route,
  startLocationId,
  destinationLocationId,
  activeStepNodeId,
  onSelectLocation,
}: IndoorMapCanvasProps) {
  const { t } = usePreferences();
  const [selectedFloorId, setSelectedFloorId] = useState<string>(
    mapData.floors[0]?.floorId ?? '',
  );
  const [zoom, setZoom] = useState<number>(1);

  useEffect(() => {
    if (activeStepNodeId) {
      const node = mapData.navigationNodes.find((n) => n.nodeId === activeStepNodeId);
      if (node && node.floorId !== selectedFloorId) {
        setSelectedFloorId(node.floorId);
        return;
      }
    }
    if (
      mapData.floors.length > 0 &&
      !mapData.floors.some((f) => f.floorId === selectedFloorId)
    ) {
      setSelectedFloorId(mapData.floors[0].floorId);
    }
  }, [activeStepNodeId, mapData.floors, mapData.navigationNodes, selectedFloorId]);

  if (mapData.mapAvailability !== 'available') {
    return (
      <section
        aria-label={t.indoorPage.mapUnavailableTitle}
        className="rounded-2xl border-2 border-dashed border-[#7C3AED]/35 bg-white p-6 text-center shadow-xs"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#7C3AED]/10 text-[#7C3AED]">
          <MapPin className="h-7 w-7" aria-hidden="true" />
        </div>
        <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900">
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.indoorPage.mapUnavailableBadge}</span>
        </span>
        <h3 className="mt-3 text-lg font-bold text-slate-900">
          {t.indoorPage.mapUnavailableTitle}
        </h3>
        <p className="mx-auto mt-1.5 max-w-xl text-sm leading-relaxed text-slate-600">
          {mapData.unavailableReason ?? t.indoorPage.mapUnavailableBody}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            to="/visual-navigator"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#7C3AED] px-4 py-2 text-sm font-semibold text-white hover:bg-[#6D28D9]"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>{t.nav.visualNavigator}</span>
          </Link>
          <Link
            to="/assistance-card"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#0F766E] bg-[#0F766E]/8 px-4 py-2 text-sm font-semibold text-[#0F766E] hover:bg-[#0F766E]/15"
          >
            <CreditCard className="h-4 w-4" aria-hidden="true" />
            <span>{t.nav.smartAssistanceCard}</span>
          </Link>
          <Link
            to="/assistant"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Bot className="h-4 w-4" aria-hidden="true" />
            <span>{t.nav.aiAssistant}</span>
          </Link>
        </div>
      </section>
    );
  }

  const floorNodes = mapData.navigationNodes.filter((n) => n.floorId === selectedFloorId);
  const floorNodeIds = new Set(floorNodes.map((n) => n.nodeId));
  const nodesById = new Map(mapData.navigationNodes.map((n) => [n.nodeId, n]));
  const locationsByNodeId = new Map(mapData.locations.map((l) => [l.nodeId, l]));

  const startLoc = mapData.locations.find(
    (l) => l.locationId === startLocationId || l.nodeId === startLocationId,
  );
  const destLoc = mapData.locations.find(
    (l) => l.locationId === destinationLocationId || l.nodeId === destinationLocationId,
  );

  const routeNodeSet = new Set(route?.pathNodeIds ?? []);
  const routeEdgePairs = new Set<string>();
  if (route && route.pathNodeIds.length > 1) {
    for (let i = 0; i < route.pathNodeIds.length - 1; i += 1) {
      const a = route.pathNodeIds[i];
      const b = route.pathNodeIds[i + 1];
      routeEdgePairs.add(`${a}->${b}`);
      routeEdgePairs.add(`${b}->${a}`);
    }
  }

  const floorEdges = mapData.navigationEdges.filter(
    (e) => floorNodeIds.has(e.fromNodeId) && floorNodeIds.has(e.toNodeId),
  );

  const hasVerifiedCoordinates = floorNodes.some((n) => n.coordinates !== null);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {mapData.floors.map((floor) => {
            const active = floor.floorId === selectedFloorId;
            return (
              <button
                key={floor.floorId}
                type="button"
                onClick={() => setSelectedFloorId(floor.floorId)}
                className={`min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  active
                    ? 'bg-[#7C3AED] text-white shadow-xs'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {floor.name}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
            aria-label={t.indoorPage.zoomOutLabel}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <ZoomOut className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="min-w-[48px] text-center text-xs font-bold text-slate-700">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.25, Number((z + 0.25).toFixed(2))))}
            aria-label={t.indoorPage.zoomInLabel}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <ZoomIn className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            aria-label={t.indoorPage.resetZoomLabel}
            className="inline-flex h-10 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.indoorPage.resetZoomLabel}</span>
          </button>
        </div>
      </div>

      {hasVerifiedCoordinates ? (
        <div className="mt-4 overflow-auto rounded-2xl border border-slate-200 bg-[#F8FAFC] p-2">
          <div
            style={{ width: `${Math.round(zoom * 100)}%`, minWidth: '100%' }}
            className="transition-all duration-200"
          >
            <svg
              viewBox="0 0 800 440"
              role="img"
              aria-label={`${mapData.stationName} indoor floor plan`}
              className="h-auto w-full select-none"
            >
              <rect
                x="12"
                y="12"
                width="776"
                height="416"
                rx="24"
                fill="#FFFFFF"
                stroke="#E2E8F0"
                strokeWidth="2"
              />

              {/* Draw all verified floor connections */}
              {floorEdges.map((edge) => {
                const a = nodesById.get(edge.fromNodeId);
                const b = nodesById.get(edge.toNodeId);
                if (!a?.coordinates || !b?.coordinates) {
                  return null;
                }
                const onRoute = routeEdgePairs.has(`${a.nodeId}->${b.nodeId}`);
                const isStairs = edge.connectionType === 'stairs';
                return (
                  <g key={`${a.nodeId}-${b.nodeId}-${edge.connectionType}`}>
                    <line
                      x1={a.coordinates.x}
                      y1={a.coordinates.y}
                      x2={b.coordinates.x}
                      y2={b.coordinates.y}
                      stroke={onRoute ? '#7C3AED' : isStairs ? '#F59E0B' : '#CBD5E1'}
                      strokeWidth={onRoute ? 7 : 3}
                      strokeDasharray={onRoute ? '10 5' : isStairs ? '5 4' : undefined}
                      strokeLinecap="round"
                    />
                  </g>
                );
              })}

              {/* Draw floor nodes */}
              {floorNodes.map((node) => {
                if (!node.coordinates) {
                  return null;
                }
                const badge = NODE_BADGE[node.type] ?? NODE_BADGE.corridor;
                const isStart = startLoc?.nodeId === node.nodeId;
                const isDest = destLoc?.nodeId === node.nodeId;
                const isActiveStep = activeStepNodeId === node.nodeId;
                const isOnRoute = routeNodeSet.has(node.nodeId);
                const mappedLoc = locationsByNodeId.get(node.nodeId);

                return (
                  <g
                    key={node.nodeId}
                    transform={`translate(${node.coordinates.x}, ${node.coordinates.y})`}
                    onClick={() => mappedLoc && onSelectLocation?.(mappedLoc.locationId)}
                    className={mappedLoc ? 'cursor-pointer' : undefined}
                  >
                    {(isStart || isDest || isActiveStep) && (
                      <circle
                        r="26"
                        fill="none"
                        stroke={isDest ? '#7C3AED' : isStart ? '#0F766E' : '#2563EB'}
                        strokeWidth="4"
                        opacity="0.85"
                      />
                    )}
                    <circle
                      r="18"
                      fill={isStart ? '#0F766E' : isDest ? '#7C3AED' : isOnRoute ? '#6D28D9' : badge.bg}
                      stroke={badge.stroke}
                      strokeWidth="2.5"
                    />
                    <text
                      textAnchor="middle"
                      dy="4"
                      fontSize="11"
                      fontWeight="700"
                      fill="#FFFFFF"
                    >
                      {badge.short}
                    </text>
                    <text
                      y="32"
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={isStart || isDest ? '700' : '600'}
                      fill="#0F172A"
                    >
                      {node.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
          {t.indoorPage.noCoordinatesOnFloor}
        </div>
      )}

      {/* Map Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <span className="h-3 w-3 rounded-full bg-[#0F766E]" aria-hidden="true" />
          {t.indoorPage.legendStart}
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <span className="h-3 w-3 rounded-full bg-[#7C3AED]" aria-hidden="true" />
          {t.indoorPage.legendDestination}
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <span className="h-3 w-3 rounded-full bg-[#16A34A]" aria-hidden="true" />
          <Accessibility className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
          LF = Lift
        </span>
        <span className="inline-flex items-center gap-1.5">ES = Escalator</span>
        <span className="inline-flex items-center gap-1.5">ST = Stairs</span>
        <span className="inline-flex items-center gap-1.5">HD = Help Desk</span>
      </div>
    </section>
  );
}
