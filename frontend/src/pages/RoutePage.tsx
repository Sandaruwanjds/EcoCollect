import { useState } from 'react'
import { Grid3X3, Map as MapIcon } from 'lucide-react'
import { Card } from '../components/Badges'
import { CityMap, type MapBinPoint } from '../components/CityMap'
import { COLOMBO_BIN_COORDS, ColomboMap } from '../components/ColomboMap'
import type { BinItem, SimulationDetail, SimulationMetrics } from '../types'

interface RoutePageProps {
  bins: BinItem[]
  run: SimulationDetail | null
  metrics: SimulationMetrics | null
}

export function RoutePage({ bins, run, metrics }: RoutePageProps) {
  const [showBaseline, setShowBaseline] = useState(true)
  const [baselineChoice, setBaselineChoice] = useState<'baseline_a' | 'baseline_b'>('baseline_a')
  const [mapMode, setMapMode] = useState<'colombo' | 'grid'>('colombo')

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

  const comparisonRoute = metrics?.routes?.[baselineChoice] ?? null

  return (
    <div className="space-y-6">
      {/* Route KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card className="p-4">
          <div className="text-xs text-slate-500">Total Distance</div>
          <div className="text-xl font-bold mt-1 text-emerald-600">{(run?.total_distance ?? 0).toFixed(2)} km</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Collection Stops</div>
          <div className="text-xl font-bold mt-1">{run?.collected_bins ?? 0}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Collected Volume</div>
          <div className="text-xl font-bold mt-1">{(run?.collected_volume ?? 0).toFixed(1)} L</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Truck Utilization</div>
          <div className="text-xl font-bold mt-1">{(run?.truck_utilization ?? 0).toFixed(1)}%</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Deferred Bins</div>
          <div className="text-xl font-bold mt-1 text-rose-600">{run?.deferred_bins ?? 0}</div>
        </Card>
      </div>

      {/* Map Card */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">
              {mapMode === 'colombo'
                ? 'Colombo Municipal Route Map'
                : 'Simulated City Route Grid'}
            </h2>
            <p className="text-xs text-slate-500">
              {run
                ? `Run ${run.id}: Depot → ${run.route?.bin_sequence?.join(' → ') || 'No stops'} → Depot`
                : 'Run a simulation to generate an intelligent collection route.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setMapMode('colombo')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition-colors ${
                  mapMode === 'colombo'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" /> Colombo Map
              </button>
              <button
                type="button"
                onClick={() => setMapMode('grid')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition-colors ${
                  mapMode === 'grid'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Grid3X3 className="w-3.5 h-3.5" /> Grid (km)
              </button>
            </div>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showBaseline}
                onChange={(e) => setShowBaseline(e.target.checked)}
                className="accent-emerald-600"
              />
              Overlay Baseline Route
            </label>
            {showBaseline && (
              <select
                value={baselineChoice}
                onChange={(e) => setBaselineChoice(e.target.value as 'baseline_a' | 'baseline_b')}
                className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="baseline_a">Baseline A (All bins, fixed order)</option>
                <option value="baseline_b">Baseline B (Same bins, fixed order)</option>
              </select>
            )}
          </div>
        </div>

        {mapMode === 'colombo' ? (
          <ColomboMap
            bins={mapBins}
            route={run?.route}
            comparisonRoute={comparisonRoute}
            showComparison={showBaseline}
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

      {/* Stop-by-stop table + comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5 lg:col-span-2">
          <h3 className="font-semibold text-sm mb-3">Route Stop Sequence</h3>
          {!run?.route?.stops?.length ? (
            <p className="text-sm text-slate-500">No route stops available yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="text-left text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2 pr-3">Seq</th>
                    <th className="py-2 pr-3">Stop</th>
                    <th className="py-2 pr-3">Coordinates (km)</th>
                    <th className="py-2 pr-3">Leg Dist</th>
                    <th className="py-2 pr-3">Cum. Dist</th>
                    <th className="py-2">Cum. Load</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {run.route.stops.map((s) => (
                    <tr key={s.sequence}>
                      <td className="py-2 pr-3 font-mono">{s.sequence}</td>
                      <td className="py-2 pr-3 font-semibold">
                        {s.stop_type === 'DEPOT' ? (
                          'CMC Depot'
                        ) : (
                          <span>
                            {s.bin_id}{' '}
                            {s.bin_id && COLOMBO_BIN_COORDS[s.bin_id] && (
                              <span className="font-normal text-slate-500">
                                ({COLOMBO_BIN_COORDS[s.bin_id].landmark})
                              </span>
                            )}
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-3 font-mono">({s.x}, {s.y})</td>
                      <td className="py-2 pr-3">{s.leg_distance.toFixed(2)} km</td>
                      <td className="py-2 pr-3">{s.cumulative_distance.toFixed(2)} km</td>
                      <td className="py-2">{s.cumulative_load.toFixed(1)} L</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <h3 className="font-semibold text-sm">Distance Comparison</h3>
          {metrics ? (
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40">
                <div className="text-slate-500">Proposed (Nearest Neighbor)</div>
                <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                  {metrics.proposed.total_distance_km.toFixed(2)} km ({metrics.proposed.collection_stops} stops)
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                <div className="text-slate-500">Baseline A (All bins, fixed order)</div>
                <div className="text-base font-bold">
                  {metrics.baseline_a.total_distance_km.toFixed(2)} km ({metrics.baseline_a.collection_stops} stops)
                </div>
                <div className="text-emerald-600 font-medium mt-0.5">
                  Saved: {metrics.comparison.distance_saved_vs_baseline_a_pct ?? 'N/A'}%
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                <div className="text-slate-500">Baseline B (Same bins, fixed order)</div>
                <div className="text-base font-bold">
                  {metrics.baseline_b.total_distance_km.toFixed(2)} km ({metrics.baseline_b.collection_stops} stops)
                </div>
                <div className="text-emerald-600 font-medium mt-0.5">
                  Saved: {metrics.comparison.distance_saved_vs_baseline_b_pct ?? 'N/A'}%
                </div>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Nearest Neighbor is a greedy heuristic — it reduces distance in typical cases but does not guarantee a globally optimal route.
              </p>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Run a simulation to view baseline route comparisons.</p>
          )}
        </Card>
      </div>
    </div>
  )
}
