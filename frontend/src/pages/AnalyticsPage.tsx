import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card } from '../components/Badges'
import type { SimulationMetrics } from '../types'

interface AnalyticsPageProps {
  metrics: SimulationMetrics | null
  runId?: string | null
}

function fmt(v: number | null | undefined, suffix = ''): string {
  if (v === null || v === undefined) return 'N/A'
  return `${v}${suffix}`
}

export function AnalyticsPage({ metrics, runId }: AnalyticsPageProps) {
  if (!metrics) {
    return (
      <Card className="p-10 text-center text-sm text-slate-500">
        No performance metrics yet. Run a simulation to compare the proposed multi-agent method against Baselines A and B.
      </Card>
    )
  }

  const { proposed, baseline_a, baseline_b, comparison } = metrics

  const chartData = [
    {
      name: 'Proposed (MAS + NN)',
      Distance: proposed.total_distance_km,
      Stops: proposed.collection_stops,
      Volume: Math.round(proposed.waste_volume_collected_l / 100) / 10, // x100 L
    },
    {
      name: 'Baseline A (All Bins)',
      Distance: baseline_a.total_distance_km,
      Stops: baseline_a.collection_stops,
      Volume: Math.round(baseline_a.waste_volume_collected_l / 100) / 10,
    },
    {
      name: 'Baseline B (Same Bins)',
      Distance: baseline_b.total_distance_km,
      Stops: baseline_b.collection_stops,
      Volume: Math.round(baseline_b.waste_volume_collected_l / 100) / 10,
    },
  ]

  return (
    <div className="space-y-6">
      {/* Headline comparison */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="text-xs text-slate-500">Distance Saved vs Baseline A</div>
          <div className="text-2xl font-bold mt-1 text-emerald-600">
            {fmt(comparison.distance_saved_vs_baseline_a_pct, '%')}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {proposed.total_distance_km} km vs {baseline_a.total_distance_km} km
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Distance Saved vs Baseline B</div>
          <div className="text-2xl font-bold mt-1 text-teal-600">
            {fmt(comparison.distance_saved_vs_baseline_b_pct, '%')}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Isolates routing effect on identical bins</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Urgent-Bin Coverage</div>
          <div className="text-2xl font-bold mt-1 text-indigo-600">
            {fmt(proposed.urgent_coverage_pct, '%')}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {proposed.urgent_bins_collected} / {proposed.urgent_bins_total} urgent bins collected
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Unnecessary Stops Avoided</div>
          <div className="text-2xl font-bold mt-1 text-amber-600">{comparison.stops_avoided_vs_baseline_a}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Baseline A had {baseline_a.unnecessary_stops} unnecessary stops</div>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <h3 className="font-semibold text-sm mb-4">Total Route Distance Comparison (km)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="Distance" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-semibold text-sm mb-4">Collection Stops &amp; Trips</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Stops" fill="#0284c7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Detailed Table */}
      <Card className="overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-semibold text-sm">Side-by-Side Evaluation Metrics {runId ? `(${runId})` : ''}</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-left text-slate-500">
              <tr>
                <th className="py-3 px-4">Metric</th>
                <th className="py-3 px-4">Proposed (MAS + NN)</th>
                <th className="py-3 px-4">Baseline A (Fixed All)</th>
                <th className="py-3 px-4">Baseline B (Same Bins, Fixed)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {[
                ['Total Route Distance (km)', proposed.total_distance_km, baseline_a.total_distance_km, baseline_b.total_distance_km],
                ['Collection Stops', proposed.collection_stops, baseline_a.collection_stops, baseline_b.collection_stops],
                ['Trips Required', proposed.trips, baseline_a.trips, baseline_b.trips],
                ['Waste Volume Collected (L)', proposed.waste_volume_collected_l, baseline_a.waste_volume_collected_l, baseline_b.waste_volume_collected_l],
                ['Urgent-Bin Coverage (%)', fmt(proposed.urgent_coverage_pct, '%'), fmt(baseline_a.urgent_coverage_pct, '%'), fmt(baseline_b.urgent_coverage_pct, '%')],
                ['Eligible Coverage (%)', fmt(proposed.collection_coverage_pct, '%'), fmt(baseline_a.collection_coverage_pct, '%'), fmt(baseline_b.collection_coverage_pct, '%')],
                ['Unnecessary Stops', proposed.unnecessary_stops, baseline_a.unnecessary_stops, baseline_b.unnecessary_stops],
                ['Truck Utilization (%)', fmt(proposed.truck_utilization_pct, '%'), fmt(baseline_a.truck_utilization_pct, '%'), fmt(baseline_b.truck_utilization_pct, '%')],
                ['Deferred Urgent Bins', proposed.deferred_urgent_bins.join(', ') || 'None', baseline_a.deferred_urgent_bins.join(', ') || 'None', baseline_b.deferred_urgent_bins.join(', ') || 'None'],
                ['Distance per Litre (km/L)', fmt(proposed.distance_per_litre_km), fmt(baseline_a.distance_per_litre_km), fmt(baseline_b.distance_per_litre_km)],
              ].map(([label, p, a, b]) => (
                <tr key={String(label)}>
                  <td className="py-2.5 px-4 font-medium">{label}</td>
                  <td className="py-2.5 px-4 font-semibold text-emerald-700 dark:text-emerald-400">{String(p)}</td>
                  <td className="py-2.5 px-4">{String(a)}</td>
                  <td className="py-2.5 px-4">{String(b)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="p-4 bg-slate-50 dark:bg-slate-800/40 text-xs text-slate-600 dark:text-slate-400">
          <b>Methodological Note:</b> {comparison.note}
        </div>
      </Card>
    </div>
  )
}
