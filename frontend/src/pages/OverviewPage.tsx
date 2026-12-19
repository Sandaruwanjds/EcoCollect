import { motion } from 'framer-motion'
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  Navigation,
  Play,
  RefreshCw,
  Trash2,
  Truck,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, PerformativeBadge, conditionHex } from '../components/Badges'
import { CityMap, type MapBinPoint } from '../components/CityMap'
import type { DashboardData } from '../types'
import type { PageKey } from '../layouts/DashboardLayout'

interface OverviewPageProps {
  data: DashboardData | null
  running: boolean
  onRunSimulation: () => void
  onRefresh: () => void
  onNavigate: (page: PageKey) => void
}

const PIE_COLORS: Record<string, string> = {
  NORMAL: '#10b981',
  MODERATE: '#f59e0b',
  HIGH: '#f97316',
  CRITICAL: '#ef4444',
}

const PRIO_COLORS: Record<string, string> = {
  CRITICAL: '#ef4444',
  HIGH: '#f97316',
  MEDIUM: '#f59e0b',
  SKIPPED: '#94a3b8',
}

export function OverviewPage({ data, running, onRunSimulation, onRefresh, onNavigate }: OverviewPageProps) {
  if (!data) {
    return <div className="p-8 text-center text-slate-500">Loading dashboard data...</div>
  }

  const { kpis, bins, condition_distribution, priority_distribution, latest_run, recent_messages } = data

  const kpiCards = [
    { label: 'Total Waste Bins', value: String(kpis.total_bins), icon: Trash2, tone: 'text-slate-700 dark:text-slate-200' },
    { label: 'Critical Bins', value: String(kpis.critical_bins), icon: AlertTriangle, tone: 'text-red-600 dark:text-red-400' },
    { label: 'Collection Required', value: String(kpis.collection_required), icon: Clock, tone: 'text-orange-600 dark:text-orange-400' },
    { label: 'Collected Bins', value: String(kpis.collected_bins), icon: CheckCircle2, tone: 'text-emerald-600 dark:text-emerald-400' },
    { label: 'Active Agents', value: String(kpis.active_agents), icon: Bot, tone: 'text-indigo-600 dark:text-indigo-400' },
    { label: 'Truck Utilization', value: `${kpis.truck_utilization.toFixed(1)}%`, icon: Truck, tone: 'text-teal-600 dark:text-teal-400' },
    { label: 'Collection Distance', value: `${kpis.collection_distance.toFixed(2)} km`, icon: Navigation, tone: 'text-sky-600 dark:text-sky-400' },
    { label: 'Deferred Requests', value: String(kpis.deferred_requests), icon: AlertTriangle, tone: 'text-rose-600 dark:text-rose-400' },
  ]

  const mapBins: MapBinPoint[] = latest_run?.initial_snapshot?.length
    ? latest_run.initial_snapshot.map((b) => ({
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

  return (
    <div className="space-y-6">
      {/* Action Banner */}
      <Card className="p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold">Multi-Agent Waste Management Overview</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {latest_run
              ? `Latest run ${latest_run.id} collected ${latest_run.collected_bins} bins (${latest_run.collected_volume.toFixed(1)} L) across ${latest_run.total_distance.toFixed(2)} km.`
              : 'No simulation has been run yet. Click "Run Simulation" to trigger all three cooperating agents.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
          <button
            type="button"
            onClick={onRunSimulation}
            disabled={running}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 shadow-sm"
          >
            <Play className="w-4 h-4" />
            {running ? 'Running Agents...' : 'Run Simulation'}
          </button>
        </div>
      </Card>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpiCards.map((k, idx) => {
          const Icon = k.icon
          return (
            <motion.div
              key={k.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: idx * 0.03 }}
            >
              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{k.label}</span>
                  <Icon className={`w-4 h-4 ${k.tone}`} />
                </div>
                <div className={`mt-2 text-2xl font-bold tracking-tight ${k.tone}`}>{k.value}</div>
              </Card>
            </motion.div>
          )
        })}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm">Current Waste Fill Levels (%)</h3>
            <button
              type="button"
              onClick={() => onNavigate('bins')}
              className="text-xs text-emerald-600 hover:underline font-medium"
            >
              Manage Bins →
            </button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bins} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="id" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(v: number) => [`${v}%`, 'Fill Level']}
                  labelFormatter={(l) => {
                    const b = bins.find((x) => x.id === l)
                    return b ? `${b.id} — ${b.location_name}` : String(l)
                  }}
                />
                <Bar dataKey="fill_level" radius={[4, 4, 0, 0]}>
                  {bins.map((b) => (
                    <Cell key={b.id} fill={conditionHex(b.condition)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-semibold text-sm mb-4">Bin Condition Distribution</h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={condition_distribution.filter((d) => d.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={42}
                  outerRadius={72}
                  paddingAngle={3}
                >
                  {condition_distribution
                    .filter((d) => d.value > 0)
                    .map((entry) => (
                      <Cell key={entry.name} fill={PIE_COLORS[entry.name] || '#64748b'} />
                    ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2 text-xs">
            {condition_distribution.map((c) => (
              <div key={c.name} className="flex items-center justify-between px-2 py-1 rounded bg-slate-50 dark:bg-slate-800/60">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: PIE_COLORS[c.name] }} />
                  {c.name}
                </span>
                <span className="font-semibold">{c.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Priority distribution + Mini route map */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm">Live Priority Distribution</h3>
            <button
              type="button"
              onClick={() => onNavigate('schedule')}
              className="text-xs text-emerald-600 hover:underline font-medium"
            >
              View Schedule →
            </button>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priority_distribution} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {priority_distribution.map((p) => (
                    <Cell key={p.name} fill={PRIO_COLORS[p.name] || '#64748b'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-sm">Mini Route Map</h3>
            <button
              type="button"
              onClick={() => onNavigate('route')}
              className="text-xs text-emerald-600 hover:underline font-medium"
            >
              Full Interactive Map →
            </button>
          </div>
          <CityMap bins={mapBins} route={latest_run?.route} compact />
        </Card>
      </div>

      {/* Recent Agent Messages */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-sm">Recent Agent Messages</h3>
          <button
            type="button"
            onClick={() => onNavigate('communication')}
            className="text-xs text-emerald-600 hover:underline font-medium"
          >
            Open Communication Console →
          </button>
        </div>
        {recent_messages.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">
            No agent messages recorded yet. Run a simulation to observe real FIPA-ACL-inspired message exchanges.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-left text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 pr-3">Performative</th>
                  <th className="py-2 pr-3">Sender → Receiver</th>
                  <th className="py-2 pr-3">Stage</th>
                  <th className="py-2">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {recent_messages.map((m) => (
                  <tr key={m.message_id}>
                    <td className="py-2 pr-3 font-mono text-slate-400">{m.sequence}</td>
                    <td className="py-2 pr-3">
                      <PerformativeBadge value={m.performative} />
                    </td>
                    <td className="py-2 pr-3 font-medium">
                      {m.sender} → {m.receiver}
                    </td>
                    <td className="py-2 pr-3 text-slate-500">{m.stage}</td>
                    <td className="py-2 text-slate-600 dark:text-slate-300 truncate max-w-md">
                      {String(m.content.bin_id || m.content.event || m.content.action || '')}{' '}
                      {m.content.reason ? `— ${String(m.content.reason)}` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
