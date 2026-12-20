import { motion } from 'framer-motion'
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Container,
  Navigation,
  Network,
  Play,
  RefreshCw,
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
import { AnimatedCard, Card, PerformativeBadge, conditionHex } from '../components/Badges'
import type { MapBinPoint } from '../components/CityMap'
import { ColomboMap } from '../components/ColomboMap'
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
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-pulse">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-24 rounded-xl bg-slate-200/70 dark:bg-slate-800/70" />
        ))}
      </div>
    )
  }

  const { kpis, bins, condition_distribution, priority_distribution, latest_run, recent_messages } = data

  const kpiCards = [
    { label: 'Total Bins', value: String(kpis.total_bins), icon: Container, accent: 'border-t-emerald-500', tone: 'text-slate-900 dark:text-white', iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400' },
    { label: 'Critical Bins', value: String(kpis.critical_bins), icon: AlertCircle, accent: 'border-t-red-500', tone: 'text-red-600 dark:text-red-400', iconBg: 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400' },
    { label: 'Collection Required', value: String(kpis.collection_required), icon: Clock, accent: 'border-t-orange-500', tone: 'text-orange-600 dark:text-orange-400', iconBg: 'bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400' },
    { label: 'Collected Bins', value: String(kpis.collected_bins), icon: CheckCircle2, accent: 'border-t-emerald-500', tone: 'text-emerald-600 dark:text-emerald-400', iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400' },
    { label: 'Active Agents', value: String(kpis.active_agents), icon: Network, accent: 'border-t-indigo-500', tone: 'text-slate-900 dark:text-white', iconBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400' },
    { label: 'Truck Utilization', value: `${kpis.truck_utilization.toFixed(1)}%`, icon: Truck, accent: 'border-t-teal-500', tone: 'text-teal-600 dark:text-teal-400', iconBg: 'bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400' },
    { label: 'Route Distance', value: `${kpis.collection_distance.toFixed(2)} km`, icon: Navigation, accent: 'border-t-sky-500', tone: 'text-sky-600 dark:text-sky-400', iconBg: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400' },
    { label: 'Deferred Requests', value: String(kpis.deferred_requests), icon: AlertCircle, accent: 'border-t-rose-500', tone: 'text-rose-600 dark:text-rose-400', iconBg: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400' },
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
      {/* Executive Action Strip */}
      <Card className="p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Dispatch Control Center
          </div>
          <h2 className="text-base font-bold">
            {latest_run
              ? `Latest Cycle ${latest_run.id} Completed`
              : 'Ready for Multi-Agent Dispatch Cycle'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {latest_run
              ? `Collected ${latest_run.collected_bins} bins (${latest_run.collected_volume.toFixed(1)} L) over ${latest_run.total_distance.toFixed(2)} km with ${latest_run.deferred_bins} deferred request(s).`
              : 'Run a simulation cycle to trigger bin monitoring, utility prioritization, capacity negotiation, and route planning.'}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <motion.button
            type="button"
            whileHover={{ scale: 1.015 }}
            whileTap={{ scale: 0.985 }}
            onClick={onRunSimulation}
            disabled={running}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 shadow-sm transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            {running ? 'Running Cycle...' : 'Run Simulation'}
          </motion.button>
        </div>
      </Card>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpiCards.map((k, idx) => {
          const Icon = k.icon
          return (
            <AnimatedCard key={k.label} delay={idx * 0.04} className={`p-4 border-t-2 ${k.accent} group`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {k.label}
                </span>
                <motion.div
                  whileHover={{ scale: 1.15, rotate: 6 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 18 }}
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${k.iconBg}`}
                >
                  <Icon className="w-4 h-4" />
                </motion.div>
              </div>
              <div className={`mt-2 text-2xl font-display font-bold tracking-tight tabular-nums ${k.tone}`}>
                {k.value}
              </div>
            </AnimatedCard>
          )
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm">Waste Fill Telemetry (%)</h3>
              <p className="text-[11px] text-slate-500">Live sensor fill percentage across all 10 municipal locations</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('bins')}
              className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
            >
              Inspect Bins <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bins} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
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
          <h3 className="font-bold text-sm mb-1">Condition Breakdown</h3>
          <p className="text-[11px] text-slate-500 mb-3">Reflex threshold classification</p>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={condition_distribution.filter((d) => d.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={44}
                  outerRadius={70}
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
          <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
            {condition_distribution.map((c) => (
              <div key={c.name} className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                <span className="flex items-center gap-1.5 text-[11px]">
                  <span className="w-2 h-2 rounded-full" style={{ background: PIE_COLORS[c.name] }} />
                  {c.name}
                </span>
                <span className="font-mono font-semibold tabular-nums">{c.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Priority + Mini Map */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm">Priority Distribution</h3>
              <p className="text-[11px] text-slate-500">Utility-based urgency tiers</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('schedule')}
              className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
            >
              View Schedule <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priority_distribution} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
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
            <div>
              <h3 className="font-bold text-sm">Colombo Dispatch Route Preview</h3>
              <p className="text-[11px] text-slate-500">Nearest Neighbor path across Colombo Municipal landmarks</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('route')}
              className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
            >
              Full Map <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <ColomboMap bins={mapBins} route={latest_run?.route} compact />
        </Card>
      </div>

      {/* Recent Message Bus Activity */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="font-bold text-sm">Recent Message Bus Activity</h3>
            <p className="text-[11px] text-slate-500">Latest persisted FIPA-ACL exchanges</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('communication')}
            className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
          >
            Message Console <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
        {recent_messages.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            No messages logged yet. Run a simulation cycle to capture live inter-agent communication.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-left text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-200/80 dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 pr-3">Performative</th>
                  <th className="py-2 pr-3">Route</th>
                  <th className="py-2 pr-3">Stage</th>
                  <th className="py-2">Payload Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {recent_messages.map((m) => (
                  <tr key={m.message_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pr-3 font-mono text-slate-400 tabular-nums">{m.sequence}</td>
                    <td className="py-2.5 pr-3">
                      <PerformativeBadge value={m.performative} />
                    </td>
                    <td className="py-2.5 pr-3 font-medium">
                      {m.sender} → {m.receiver}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-500">{m.stage}</td>
                    <td className="py-2.5 text-slate-600 dark:text-slate-300 truncate max-w-md">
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
