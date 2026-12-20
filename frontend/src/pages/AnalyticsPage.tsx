import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Layers,
  Lightbulb,
  ListChecks,
  MapPin,
  Route,
  Trash2,
  Truck,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AnimatedCard, Card } from '../components/Badges'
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
      <Card className="p-10 rounded-2xl text-center text-sm text-slate-500">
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
      barColor: '#10b981',
    },
    {
      name: 'Baseline A (All Bins)',
      Distance: baseline_a.total_distance_km,
      Stops: baseline_a.collection_stops,
      barColor: '#0ea5e9',
    },
    {
      name: 'Baseline B (Same Bins)',
      Distance: baseline_b.total_distance_km,
      Stops: baseline_b.collection_stops,
      barColor: '#8b5cf6',
    },
  ]

  const kpis = [
    {
      label: 'Distance Saved vs Baseline A',
      value: fmt(comparison.distance_saved_vs_baseline_a_pct, '%'),
      sub: `${proposed.total_distance_km} km vs ${baseline_a.total_distance_km} km`,
      icon: Route,
      cardBg:
        'bg-gradient-to-br from-emerald-50/90 via-white to-green-50/80 dark:from-emerald-950/50 dark:via-navy-900 dark:to-emerald-950/30 border-emerald-200/70 dark:border-emerald-800/50',
      iconBg: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
      tone: 'text-emerald-700 dark:text-emerald-400',
    },
    {
      label: 'Distance Saved vs Baseline B',
      value: fmt(comparison.distance_saved_vs_baseline_b_pct, '%'),
      sub: 'Isolates routing effect on identical bins',
      icon: Layers,
      cardBg:
        'bg-gradient-to-br from-sky-50/90 via-white to-blue-50/75 dark:from-sky-950/40 dark:via-navy-900 dark:to-blue-950/30 border-sky-200/70 dark:border-sky-800/40',
      iconBg: 'bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400',
      tone: 'text-sky-700 dark:text-sky-400',
    },
    {
      label: 'Urgent-Bin Coverage',
      value: fmt(proposed.urgent_coverage_pct, '%'),
      sub: `${proposed.urgent_bins_collected} / ${proposed.urgent_bins_total} urgent bins collected`,
      icon: Truck,
      cardBg:
        'bg-gradient-to-br from-violet-50/90 via-white to-indigo-50/75 dark:from-violet-950/40 dark:via-navy-900 dark:to-indigo-950/30 border-violet-200/70 dark:border-violet-800/40',
      iconBg: 'bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400',
      tone: 'text-violet-700 dark:text-violet-400',
    },
    {
      label: 'Unnecessary Stops Avoided',
      value: String(comparison.stops_avoided_vs_baseline_a),
      sub: `Baseline A had ${baseline_a.unnecessary_stops} unnecessary stops`,
      icon: AlertTriangle,
      cardBg:
        'bg-gradient-to-br from-amber-50/90 via-white to-orange-50/75 dark:from-amber-950/40 dark:via-navy-900 dark:to-orange-950/30 border-amber-200/70 dark:border-amber-800/40',
      iconBg: 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400',
      tone: 'text-amber-700 dark:text-amber-400',
    },
  ]

  const insights = [
    `${fmt(comparison.distance_saved_vs_baseline_a_pct, '%')} distance reduction vs Baseline A (${baseline_a.total_distance_km} km → ${proposed.total_distance_km} km).`,
    `${comparison.stops_avoided_vs_baseline_a} unnecessary stop(s) avoided compared to fixed-schedule Baseline A.`,
    `Same-bin test (Baseline B: ${baseline_b.total_distance_km} km) isolates the Nearest Neighbor routing benefit.`,
    proposed.urgent_bins_total > 0
      ? `${proposed.urgent_bins_collected} of ${proposed.urgent_bins_total} urgent bins collected (${fmt(proposed.urgent_coverage_pct, '%')} coverage).`
      : 'No urgent bins exceeded collection thresholds in this simulation cycle.',
  ]

  const metricRows: Array<[string, typeof MapPin, string | number, string | number, string | number]> = [
    ['Total Route Distance (km)', MapPin, proposed.total_distance_km, baseline_a.total_distance_km, baseline_b.total_distance_km],
    ['Collection Stops', Trash2, proposed.collection_stops, baseline_a.collection_stops, baseline_b.collection_stops],
    ['Trips Required', Route, proposed.trips, baseline_a.trips, baseline_b.trips],
    ['Waste Volume Collected (L)', Database, proposed.waste_volume_collected_l, baseline_a.waste_volume_collected_l, baseline_b.waste_volume_collected_l],
    ['Urgent-Bin Coverage (%)', CheckCircle2, fmt(proposed.urgent_coverage_pct, '%'), fmt(baseline_a.urgent_coverage_pct, '%'), fmt(baseline_b.urgent_coverage_pct, '%')],
    ['Eligible Coverage (%)', CheckCircle2, fmt(proposed.collection_coverage_pct, '%'), fmt(baseline_a.collection_coverage_pct, '%'), fmt(baseline_b.collection_coverage_pct, '%')],
    ['Unnecessary Stops', AlertTriangle, proposed.unnecessary_stops, baseline_a.unnecessary_stops, baseline_b.unnecessary_stops],
    ['Truck Utilization (%)', Truck, fmt(proposed.truck_utilization_pct, '%'), fmt(baseline_a.truck_utilization_pct, '%'), fmt(baseline_b.truck_utilization_pct, '%')],
    ['Deferred Urgent Bins', Layers, proposed.deferred_urgent_bins.join(', ') || 'None', baseline_a.deferred_urgent_bins.join(', ') || 'None', baseline_b.deferred_urgent_bins.join(', ') || 'None'],
    ['Distance per Litre (km/L)', Route, fmt(proposed.distance_per_litre_km), fmt(baseline_a.distance_per_litre_km), fmt(baseline_b.distance_per_litre_km)],
  ]

  return (
    <div className="space-y-5">
      {/* 4 Pastel Headline KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k, idx) => {
          const Icon = k.icon
          return (
            <AnimatedCard
              key={k.label}
              delay={idx * 0.04}
              className={`p-4 rounded-2xl border ${k.cardBg}`}
            >
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${k.iconBg}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 leading-tight">
                    {k.label}
                  </div>
                  <div className={`text-2xl font-display font-extrabold tracking-tight tabular-nums mt-0.5 ${k.tone}`}>
                    {k.value}
                  </div>
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                    {k.sub}
                  </div>
                </div>
              </div>
            </AnimatedCard>
          )
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5 rounded-2xl">
          <div className="flex items-center gap-2 mb-4">
            <Route className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="font-bold text-sm">Total Route Distance Comparison (km)</h3>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 20, right: 12, left: -10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v: number) => [`${v} km`, 'Distance']} />
                <Bar dataKey="Distance" radius={[8, 8, 0, 0]} maxBarSize={68}>
                  {chartData.map((d) => (
                    <Cell key={d.name} fill={d.barColor} />
                  ))}
                  <LabelList
                    dataKey="Distance"
                    position="top"
                    formatter={(v: number) => `${v.toFixed(2)} km`}
                    style={{ fontSize: 11, fontWeight: 700, fill: '#0f172a' }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 rounded-2xl">
          <div className="flex items-center gap-2 mb-4">
            <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="font-bold text-sm">Collection Stops &amp; Trips</h3>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 20, right: 12, left: -10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Stops" fill="#8b5cf6" radius={[8, 8, 0, 0]} maxBarSize={68}>
                  <LabelList
                    dataKey="Stops"
                    position="top"
                    style={{ fontSize: 11, fontWeight: 700, fill: '#6d28d9' }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Bottom 2-Column Split: Evaluation Table (8 cols) + Key Insights (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <Card className="overflow-hidden rounded-2xl xl:col-span-8">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <ListChecks className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="font-bold text-sm">
              Side-by-Side Evaluation Metrics {runId ? `(${runId})` : ''}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[11px] font-bold">
                  <th className="py-3 px-4 bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300">
                    Metric
                  </th>
                  <th className="py-3 px-4 bg-emerald-50/90 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 text-center">
                    Proposed (MAS + NN)
                  </th>
                  <th className="py-3 px-4 bg-sky-50/90 dark:bg-sky-500/15 text-sky-800 dark:text-sky-300 text-center">
                    Baseline A (Fixed All)
                  </th>
                  <th className="py-3 px-4 bg-violet-50/90 dark:bg-violet-500/15 text-violet-800 dark:text-violet-300 text-center">
                    Baseline B (Same Bins)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {metricRows.map(([label, Icon, p, a, b]) => (
                  <tr key={label} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 font-medium text-slate-700 dark:text-slate-200">
                      <span className="inline-flex items-center gap-2">
                        <Icon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        {label}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-bold text-emerald-700 dark:text-emerald-400 text-center bg-emerald-50/30 dark:bg-emerald-500/5">
                      {String(p)}
                    </td>
                    <td className="py-2.5 px-4 text-center">{String(a)}</td>
                    <td className="py-2.5 px-4 text-center">{String(b)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Key Insights Panel */}
        <Card className="p-5 rounded-2xl xl:col-span-4 bg-gradient-to-b from-emerald-50/80 via-white to-white dark:from-emerald-950/40 dark:via-navy-900 dark:to-navy-900 border-emerald-200/70 dark:border-emerald-800/50 space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Lightbulb className="w-4 h-4" />
            </span>
            <h3 className="font-bold text-sm">Key Insights</h3>
          </div>

          <ul className="space-y-3 text-xs">
            {insights.map((text) => (
              <li key={text} className="flex items-start gap-2.5 text-slate-700 dark:text-slate-200 leading-relaxed">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>{text}</span>
              </li>
            ))}
          </ul>

          <div className="pt-3 border-t border-emerald-200/60 dark:border-emerald-800/50 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            <strong className="text-slate-700 dark:text-slate-200">Methodological Note:</strong> {comparison.note}
          </div>
        </Card>
      </div>
    </div>
  )
}
