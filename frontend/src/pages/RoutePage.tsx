import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Clock,
  Grid3X3,
  Home,
  ListOrdered,
  Map as MapIcon,
  MapPin,
  Play,
  RotateCcw,
  Route,
  Trash2,
  Truck,
} from 'lucide-react'
import { AnimatedCard, Card } from '../components/Badges'
import { CityMap, type MapBinPoint } from '../components/CityMap'
import { COLOMBO_ZONES, ColomboMap, ROUTE_LEG_COLORS } from '../components/ColomboMap'
import { api } from '../services/api'
import type { BinItem, SimulationDetail, SimulationMetrics } from '../types'

interface RoutePageProps {
  bins: BinItem[]
  run: SimulationDetail | null
  metrics: SimulationMetrics | null
  running?: boolean
  activeDataset?: string
  onRunSimulation?: () => void
  onRefresh?: () => void
}

const DATASET_PILLS = [
  { key: 'colombo_central', label: 'Colombo Central' },
  { key: 'colombo_north', label: 'Colombo North & Port' },
  { key: 'colombo_south', label: 'Colombo South Coastal' },
]

export function RoutePage({
  bins,
  run,
  metrics,
  running = false,
  activeDataset = 'colombo_central',
  onRunSimulation,
  onRefresh,
}: RoutePageProps) {
  const [showBaseline, setShowBaseline] = useState(true)
  const [baselineChoice, setBaselineChoice] = useState<'baseline_a' | 'baseline_b'>('baseline_a')
  const [mapMode, setMapMode] = useState<'colombo' | 'grid'>('colombo')
  const [resetting, setResetting] = useState(false)
  const [switchingDs, setSwitchingDs] = useState<string | null>(null)

  const activeZone = COLOMBO_ZONES[activeDataset] ?? COLOMBO_ZONES.colombo_central

  const handleSwitchDataset = async (key: string) => {
    setSwitchingDs(key)
    try {
      await api.switchDataset(key, true)
      onRefresh?.()
    } finally {
      setSwitchingDs(null)
    }
  }

  const mapBins: MapBinPoint[] = run?.initial_snapshot?.length
    ? run.initial_snapshot.map((b) => ({
        bin_id: String(b.bin_id),
        location_name: String(b.location_name),
        x: Number(b.x),
        y: Number(b.y),
        fill_level: Number(b.fill_level),
        condition: String(b.condition || 'NORMAL'),
      }))
    : bins.map((b) => ({
        bin_id: b.id,
        location_name: b.location_name,
        x: b.x,
        y: b.y,
        fill_level: b.fill_level,
        condition: b.condition,
      }))

  const binFillLookup = Object.fromEntries(mapBins.map((b) => [b.bin_id, b.fill_level]))
  const comparisonRoute = metrics?.routes?.[baselineChoice] ?? null

  const handleReset = async () => {
    setResetting(true)
    try {
      await api.reset()
      onRefresh?.()
    } finally {
      setResetting(false)
    }
  }

  const util = Math.min(100, Math.max(0, run?.truck_utilization ?? 0))

  const topKpis = [
    {
      label: 'Total Distance',
      value: `${(run?.total_distance ?? 0).toFixed(2)} km`,
      icon: MapIcon,
      cardBg:
        'bg-gradient-to-br from-emerald-50/90 via-white to-green-50/80 dark:from-emerald-950/50 dark:via-navy-900 dark:to-emerald-950/30 border-emerald-200/70 dark:border-emerald-800/50',
      iconBg: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
      tone: 'text-emerald-700 dark:text-emerald-400',
    },
    {
      label: 'Collection Stops',
      value: String(run?.collected_bins ?? 0),
      icon: MapPin,
      cardBg:
        'bg-gradient-to-br from-violet-50/90 via-white to-indigo-50/75 dark:from-violet-950/40 dark:via-navy-900 dark:to-indigo-950/30 border-violet-200/70 dark:border-violet-800/40',
      iconBg: 'bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400',
      tone: 'text-slate-900 dark:text-white',
    },
    {
      label: 'Collected Volume',
      value: `${(run?.collected_volume ?? 0).toFixed(1)} L`,
      icon: Trash2,
      cardBg:
        'bg-gradient-to-br from-teal-50/90 via-white to-emerald-50/80 dark:from-teal-950/40 dark:via-navy-900 dark:to-emerald-950/30 border-teal-200/70 dark:border-teal-800/40',
      iconBg: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
      tone: 'text-slate-900 dark:text-white',
    },
    {
      label: 'Truck Utilization',
      value: `${util.toFixed(1)}%`,
      icon: Truck,
      progress: util,
      cardBg:
        'bg-gradient-to-br from-sky-50/90 via-white to-cyan-50/75 dark:from-sky-950/40 dark:via-navy-900 dark:to-cyan-950/30 border-sky-200/70 dark:border-sky-800/40',
      iconBg: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
      tone: 'text-slate-900 dark:text-white',
    },
    {
      label: 'Deferred Bins',
      value: String(run?.deferred_bins ?? 0),
      icon: Clock,
      cardBg:
        'bg-gradient-to-br from-rose-50/90 via-white to-red-50/75 dark:from-rose-950/40 dark:via-navy-900 dark:to-red-950/30 border-rose-200/70 dark:border-rose-800/40',
      iconBg: 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400',
      tone: 'text-rose-600 dark:text-rose-400',
    },
  ]

  const sequenceText =
    run?.route?.bin_sequence && run.route.bin_sequence.length > 0
      ? `Depot → ${run.route.bin_sequence.join(' → ')} → Depot`
      : 'Depot → No stops → Depot'

  return (
    <div className="space-y-5">
      {/* 5 Pastel Route KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        {topKpis.map((k, idx) => {
          const Icon = k.icon
          return (
            <AnimatedCard
              key={k.label}
              delay={idx * 0.035}
              className={`p-4 rounded-2xl border ${k.cardBg}`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${k.iconBg}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 truncate">
                    {k.label}
                  </div>
                  <div className={`text-xl font-display font-extrabold tracking-tight tabular-nums leading-tight mt-0.5 ${k.tone}`}>
                    {k.value}
                  </div>
                </div>
              </div>
              {k.progress !== undefined && (
                <div className="mt-2.5 h-1.5 w-full rounded-full bg-emerald-200/60 dark:bg-emerald-950/70 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-green-500 transition-all duration-500"
                    style={{ width: `${k.progress}%` }}
                  />
                </div>
              )}
            </AnimatedCard>
          )
        })}
      </div>

      {/* Main 2-Column Split: Left Map (8 cols) + Right Route Summary & Sequence (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Map + Distance Comparison */}
        <div className="xl:col-span-8 space-y-5">
          <Card className="p-5 rounded-2xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <MapIcon className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-base font-bold leading-tight">
                    {mapMode === 'colombo' ? 'Colombo Municipal Route Map' : 'Simulated City Route Grid'}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {run ? `Run ${run.id}: ${sequenceText}` : 'Run a simulation to generate an intelligent collection route.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setMapMode('colombo')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                      mapMode === 'colombo'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <MapIcon className="w-3.5 h-3.5" /> Colombo Map
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapMode('grid')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                      mapMode === 'grid'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Grid3X3 className="w-3.5 h-3.5" /> Grid (km)
                  </button>
                </div>

                <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={showBaseline}
                    onChange={(e) => setShowBaseline(e.target.checked)}
                    className="accent-emerald-600 rounded"
                  />
                  Baseline
                </label>
                {showBaseline && (
                  <select
                    value={baselineChoice}
                    onChange={(e) => setBaselineChoice(e.target.value as 'baseline_a' | 'baseline_b')}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                  >
                    <option value="baseline_a">Baseline A (All bins)</option>
                    <option value="baseline_b">Baseline B (Same bins)</option>
                  </select>
                )}
              </div>
            </div>

            {/* Dataset Zone Switcher Strip */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mr-1">
                Dataset Zone:
              </span>
              {DATASET_PILLS.map((ds) => {
                const isActive = activeDataset === ds.key
                return (
                  <button
                    key={ds.key}
                    type="button"
                    disabled={switchingDs !== null}
                    onClick={() => handleSwitchDataset(ds.key)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50'
                    }`}
                  >
                    {switchingDs === ds.key ? 'Loading...' : ds.label}
                  </button>
                )
              })}
            </div>

            {mapMode === 'colombo' ? (
              <ColomboMap
                bins={mapBins}
                route={run?.route}
                comparisonRoute={comparisonRoute}
                showComparison={showBaseline}
                datasetKey={activeDataset}
              />
            ) : (
              <CityMap
                bins={mapBins}
                route={run?.route}
                comparisonRoute={comparisonRoute}
                showComparison={showBaseline}
              />
            )}
          </Card>

          {/* Distance Comparison Bar */}
          {metrics && (
            <Card className="p-5 rounded-2xl">
              <h3 className="font-bold text-sm mb-3">Route Efficiency Comparison</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/50">
                  <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                    Proposed (Nearest Neighbor)
                  </div>
                  <div className="text-lg font-display font-extrabold text-emerald-800 dark:text-emerald-400 mt-1 tabular-nums">
                    {metrics.proposed.total_distance_km.toFixed(2)} km
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{metrics.proposed.collection_stops} stops</div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60">
                  <div className="text-[11px] font-medium text-slate-500">Baseline A (All bins, fixed)</div>
                  <div className="text-lg font-display font-extrabold mt-1 tabular-nums">
                    {metrics.baseline_a.total_distance_km.toFixed(2)} km
                  </div>
                  <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                    Saved: {metrics.comparison.distance_saved_vs_baseline_a_pct ?? 'N/A'}%
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60">
                  <div className="text-[11px] font-medium text-slate-500">Baseline B (Same bins, fixed)</div>
                  <div className="text-lg font-display font-extrabold mt-1 tabular-nums">
                    {metrics.baseline_b.total_distance_km.toFixed(2)} km
                  </div>
                  <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                    Saved: {metrics.comparison.distance_saved_vs_baseline_b_pct ?? 'N/A'}%
                  </div>
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* RIGHT COLUMN: Optimized Route Summary + Numbered Collection Sequence + Action Buttons */}
        <div className="xl:col-span-4 space-y-4">
          <Card className="p-5 rounded-2xl space-y-4">
            <div className="flex items-center gap-2">
              <Route className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="font-bold text-sm">Optimized Route (Nearest Neighbor)</h3>
            </div>

            {/* Sequence pill banner */}
            <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 text-center font-mono text-xs font-bold text-emerald-900 dark:text-emerald-200 break-words">
              {sequenceText}
            </div>

            {/* 3 Mini Metric Tiles */}
            <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-center">
                <div className="text-[10px] text-slate-500">Distance</div>
                <div className="font-bold mt-0.5 text-emerald-700 dark:text-emerald-400">
                  {(run?.total_distance ?? 0).toFixed(2)} km
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-center">
                <div className="text-[10px] text-slate-500">Stops</div>
                <div className="font-bold mt-0.5">{run?.collected_bins ?? 0}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-center">
                <div className="text-[10px] text-slate-500">Volume</div>
                <div className="font-bold mt-0.5">{(run?.collected_volume ?? 0).toFixed(0)} L</div>
              </div>
            </div>
          </Card>

          {/* Numbered Collection Sequence Timeline */}
          <Card className="p-5 rounded-2xl space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ListOrdered className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="font-bold text-sm">Collection Sequence</h3>
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                {run?.route?.stops?.length ?? 0} waypoints
              </span>
            </div>

            {!run?.route?.stops?.length ? (
              <div className="py-6 text-center text-xs text-slate-500">
                No route stops yet. Click <strong>Run Optimization</strong> below to compute a route.
              </div>
            ) : (
              <div className="space-y-2.5">
                {run.route.stops.map((s, idx) => {
                  const isDepot = s.stop_type === 'DEPOT'
                  const isStart = idx === 0
                  const fill = s.bin_id ? binFillLookup[s.bin_id] : undefined
                  const landmark = s.bin_id ? activeZone.bins[s.bin_id]?.landmark : undefined
                  const legColor =
                    idx === 0
                      ? '#059669'
                      : isDepot
                        ? '#0f766e'
                        : ROUTE_LEG_COLORS[(idx - 1) % ROUTE_LEG_COLORS.length]
                  return (
                    <div
                      key={s.sequence}
                      className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-6 h-6 rounded-full text-white text-[11px] font-mono font-bold flex items-center justify-center shrink-0"
                          style={{ backgroundColor: legColor }}
                        >
                          {idx + 1}
                        </span>
                        <span className="w-6 h-6 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shrink-0">
                          {isDepot ? (
                            <Home className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                            {isDepot ? (isStart ? 'CMC Depot (Start)' : 'CMC Depot (End)') : s.bin_id}
                          </div>
                          {!isDepot && landmark && (
                            <div className="text-[10.5px] text-slate-500 truncate">{landmark}</div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        {fill !== undefined && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
                            {Math.round(fill)}%
                          </span>
                        )}
                        <span className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400">
                          {s.leg_distance.toFixed(2)} km
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>

          {/* Bottom Action Buttons: Run Optimization + Reset */}
          <div className="grid grid-cols-2 gap-3">
            <motion.button
              type="button"
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              onClick={onRunSimulation}
              disabled={running || !onRunSimulation}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-green-600 text-white hover:from-emerald-700 hover:to-green-700 disabled:opacity-50 shadow-md shadow-emerald-600/20 transition-all"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {running ? 'Optimizing...' : 'Run Optimization'}
            </motion.button>
            <button
              type="button"
              onClick={handleReset}
              disabled={resetting}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold bg-white dark:bg-navy-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {resetting ? 'Resetting...' : 'Reset'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
