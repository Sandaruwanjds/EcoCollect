import { motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowRight,
  BarChart2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Database,
  MapPin,
  MessageSquare,
  Navigation,
  Network,
  PieChart as PieChartIcon,
  Play,
  Radar,
  RefreshCw,
  Route,
  Send,
  Trash2,
  Truck,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AnimatedCard, Card, conditionHex } from '../components/Badges'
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

const CONDITION_RANGES: Record<string, string> = {
  NORMAL: 'Normal (< 50%)',
  MODERATE: 'Moderate (50–75%)',
  HIGH: 'High (75–95%)',
  CRITICAL: 'Critical (≥ 95%)',
}

const PERFORMATIVE_PILL: Record<string, { bg: string; dot: string }> = {
  INFORM: {
    bg: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    dot: 'bg-emerald-500',
  },
  PROPOSE: {
    bg: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
    dot: 'bg-sky-500',
  },
  ACCEPT: {
    bg: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
    dot: 'bg-violet-500',
  },
  REJECT: {
    bg: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
    dot: 'bg-rose-500',
  },
  REQUEST: {
    bg: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  CONFIRM: {
    bg: 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300',
    dot: 'bg-teal-500',
  },
  FAILURE: {
    bg: 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300',
    dot: 'bg-red-500',
  },
}

function shortAgentName(name: string): string {
  return name.replace(/Agent$/, '')
}

export function OverviewPage({
  data,
  running,
  onRunSimulation,
  onRefresh,
  onNavigate,
}: OverviewPageProps) {
  if (!data) {
    return (
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 animate-pulse">
        <div className="xl:col-span-8 space-y-5">
          <div className="h-32 rounded-2xl bg-emerald-100/60 dark:bg-emerald-950/40" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-24 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60" />
            ))}
          </div>
        </div>
        <div className="xl:col-span-4 space-y-5">
          <div className="h-56 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60" />
          <div className="h-52 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60" />
        </div>
      </div>
    )
  }

  const { kpis, bins, condition_distribution, latest_run, recent_messages } = data

  const kpiCards = [
    {
      label: 'Total Bins',
      value: String(kpis.total_bins),
      icon: Trash2,
      cardBg:
        'bg-gradient-to-br from-emerald-50/90 via-white to-green-50/80 dark:from-emerald-950/50 dark:via-navy-900 dark:to-emerald-950/30 border-emerald-200/60 dark:border-emerald-800/50',
      iconBg: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
      watermark: 'text-emerald-500 opacity-15',
      valueTone: 'text-slate-900 dark:text-white',
    },
    {
      label: 'Critical Bins',
      value: String(kpis.critical_bins),
      icon: AlertTriangle,
      cardBg:
        'bg-gradient-to-br from-rose-50/90 via-white to-red-50/70 dark:from-rose-950/40 dark:via-navy-900 dark:to-red-950/30 border-rose-200/60 dark:border-rose-800/40',
      iconBg: 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400',
      watermark: 'text-rose-500 opacity-15',
      valueTone: 'text-rose-600 dark:text-rose-400',
    },
    {
      label: 'Collection Required',
      value: String(kpis.collection_required),
      icon: Truck,
      cardBg:
        'bg-gradient-to-br from-amber-50/90 via-white to-orange-50/70 dark:from-amber-950/40 dark:via-navy-900 dark:to-orange-950/30 border-amber-200/60 dark:border-amber-800/40',
      iconBg: 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400',
      watermark: 'text-amber-500 opacity-15',
      valueTone: 'text-slate-900 dark:text-white',
    },
    {
      label: 'Collected Bins',
      value: String(kpis.collected_bins),
      icon: CheckCircle2,
      cardBg:
        'bg-gradient-to-br from-teal-50/90 via-white to-emerald-50/80 dark:from-teal-950/40 dark:via-navy-900 dark:to-emerald-950/30 border-teal-200/60 dark:border-teal-800/40',
      iconBg: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
      watermark: 'text-teal-500 opacity-15',
      valueTone: 'text-emerald-700 dark:text-emerald-400',
    },
    {
      label: 'Active Agents',
      value: String(kpis.active_agents),
      icon: Network,
      cardBg:
        'bg-gradient-to-br from-violet-50/85 via-white to-indigo-50/70 dark:from-violet-950/40 dark:via-navy-900 dark:to-indigo-950/30 border-violet-200/60 dark:border-violet-800/40',
      iconBg: 'bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400',
      watermark: 'text-violet-500 opacity-15',
      valueTone: 'text-slate-900 dark:text-white',
    },
    {
      label: 'Truck Utilization',
      value: `${kpis.truck_utilization.toFixed(1)}%`,
      icon: Truck,
      progress: Math.min(100, Math.max(0, kpis.truck_utilization)),
      cardBg:
        'bg-gradient-to-br from-sky-50/90 via-white to-blue-50/70 dark:from-sky-950/40 dark:via-navy-900 dark:to-blue-950/30 border-sky-200/60 dark:border-sky-800/40',
      iconBg: 'bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400',
      watermark: 'text-sky-500 opacity-15',
      valueTone: 'text-slate-900 dark:text-white',
    },
    {
      label: 'Route Distance',
      value: `${kpis.collection_distance.toFixed(2)} km`,
      icon: Navigation,
      cardBg:
        'bg-gradient-to-br from-cyan-50/90 via-white to-sky-50/70 dark:from-cyan-950/40 dark:via-navy-900 dark:to-sky-950/30 border-cyan-200/60 dark:border-cyan-800/40',
      iconBg: 'bg-cyan-100 text-cyan-600 dark:bg-cyan-500/20 dark:text-cyan-400',
      watermark: 'text-cyan-500 opacity-15',
      valueTone: 'text-slate-900 dark:text-white',
    },
    {
      label: 'Deferred Requests',
      value: String(kpis.deferred_requests),
      icon: Clock,
      cardBg:
        'bg-gradient-to-br from-pink-50/90 via-white to-rose-50/70 dark:from-pink-950/40 dark:via-navy-900 dark:to-rose-950/30 border-pink-200/60 dark:border-pink-800/40',
      iconBg: 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400',
      watermark: 'text-pink-500 opacity-15',
      valueTone: 'text-slate-900 dark:text-white',
    },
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

  const agentCards = [
    {
      name: 'Bin Monitoring Agent',
      role: 'Simple Reflex Agent',
      icon: Radar,
      cardTone: 'bg-emerald-50/80 dark:bg-emerald-500/10 border-emerald-200/70 dark:border-emerald-500/20',
      iconTone: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300',
    },
    {
      name: 'Priority Scheduling Agent',
      role: 'Utility-Based Agent',
      icon: CalendarClock,
      cardTone: 'bg-sky-50/80 dark:bg-sky-500/10 border-sky-200/70 dark:border-sky-500/20',
      iconTone: 'bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300',
    },
    {
      name: 'Route Truck Agent',
      role: 'Goal-Based Agent',
      icon: Send,
      cardTone: 'bg-violet-50/80 dark:bg-violet-500/10 border-violet-200/70 dark:border-violet-500/20',
      iconTone: 'bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300',
    },
  ]

  const routePreviewText =
    latest_run?.route?.bin_sequence && latest_run.route.bin_sequence.length > 0
      ? `Depot → ${latest_run.route.bin_sequence.join(' → ')} → Depot`
      : 'Depot → Standby'

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* LEFT MAIN COLUMN (8 cols) */}
      <div className="xl:col-span-8 space-y-5">
        {/* Welcome Hero Banner with Eco City & Truck Illustration */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="relative overflow-hidden rounded-2xl border border-emerald-200/80 dark:border-emerald-800/50 bg-gradient-to-r from-[#dcfce7] via-[#ecfdf5] to-[#d1fae5] dark:from-[#0a291f] dark:via-[#0d2f24] dark:to-[#07211a] p-5 sm:p-6 shadow-sm"
        >
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-md">
              <h2 className="text-xl sm:text-2xl font-display font-extrabold text-emerald-950 dark:text-white tracking-tight">
                Welcome to EcoCollect
              </h2>
              <p className="text-xs sm:text-sm font-medium text-emerald-800/80 dark:text-emerald-200/80">
                Intelligent Waste Management &amp; Collection System
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-2.5">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onRunSimulation}
                  disabled={running}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 shadow-sm shadow-emerald-600/25 transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  {running ? 'Running Cycle...' : 'Run Simulation'}
                </motion.button>
                <button
                  type="button"
                  onClick={onRefresh}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/85 dark:bg-navy-900/75 text-emerald-900 dark:text-emerald-100 border border-emerald-200 dark:border-emerald-700/60 hover:bg-white dark:hover:bg-navy-800 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Refresh
                </button>
              </div>
            </div>

            {/* Clean Illustrated Eco-City & Recycling Truck SVG */}
            <div className="hidden md:block shrink-0 w-72 h-28 -my-2 -mr-2 pointer-events-none select-none">
              <svg viewBox="0 0 320 120" className="w-full h-full">
                {/* Soft city buildings */}
                <g fill="#10b981" fillOpacity="0.22">
                  <rect x="40" y="34" width="22" height="62" rx="3" />
                  <rect x="68" y="18" width="26" height="78" rx="3" />
                  <rect x="100" y="42" width="20" height="54" rx="3" />
                  <rect x="126" y="28" width="28" height="68" rx="3" />
                  <rect x="160" y="46" width="22" height="50" rx="3" />
                </g>
                {/* Rolling green ground */}
                <path d="M0 105 Q95 82 190 96 T320 88 L320 120 L0 120 Z" fill="#22c55e" fillOpacity="0.45" />
                <path d="M0 112 Q120 96 240 108 T320 100 L320 120 L0 120 Z" fill="#16a34a" fillOpacity="0.75" />
                {/* Trees */}
                <g>
                  <rect x="26" y="84" width="4" height="16" fill="#065f46" />
                  <circle cx="28" cy="76" r="13" fill="#16a34a" />
                  <rect x="276" y="72" width="6" height="24" fill="#065f46" />
                  <circle cx="279" cy="60" r="19" fill="#22c55e" />
                  <circle cx="266" cy="70" r="12" fill="#15803d" />
                </g>
                {/* EcoCollect Recycling Truck */}
                <g transform="translate(154, 48)">
                  {/* Truck cargo body */}
                  <rect x="30" y="4" width="68" height="42" rx="6" fill="#15803d" />
                  <rect x="34" y="8" width="60" height="34" rx="4" fill="#16a34a" />
                  {/* Recycling icon on truck */}
                  <circle cx="64" cy="25" r="11" fill="#ffffff" fillOpacity="0.18" />
                  <path
                    d="M64 18 L69 27 H59 Z"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                  {/* Truck cab */}
                  <path d="M28 16 H12 C8 16 5 19 4 24 L2 38 C2 43 5 46 10 46 H28 Z" fill="#0f766e" />
                  <path d="M24 20 H14 L10 30 H24 Z" fill="#bbf7d0" />
                  {/* Wheels */}
                  <circle cx="18" cy="48" r="8" fill="#0f172a" />
                  <circle cx="18" cy="48" r="3.5" fill="#cbd5e1" />
                  <circle cx="76" cy="48" r="8" fill="#0f172a" />
                  <circle cx="76" cy="48" r="3.5" fill="#cbd5e1" />
                </g>
              </svg>
            </div>
          </div>
        </motion.div>

        {/* 8 Soft Pastel-Tinted KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {kpiCards.map((k, idx) => {
            const Icon = k.icon
            return (
              <AnimatedCard
                key={k.label}
                delay={idx * 0.035}
                className={`relative overflow-hidden p-4 rounded-2xl border ${k.cardBg}`}
              >
                <div className="relative z-10 flex items-start gap-3">
                  <motion.div
                    whileHover={{ scale: 1.12, rotate: 6 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 18 }}
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${k.iconBg}`}
                  >
                    <Icon className="w-5 h-5" />
                  </motion.div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 truncate">
                      {k.label}
                    </div>
                    <div
                      className={`mt-0.5 text-xl font-display font-extrabold tracking-tight tabular-nums ${k.valueTone}`}
                    >
                      {k.value}
                    </div>
                  </div>
                </div>
                {k.progress !== undefined && (
                  <div className="relative z-10 mt-2.5 h-1.5 w-full rounded-full bg-sky-200/70 dark:bg-sky-900/50 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-500"
                      style={{ width: `${k.progress}%` }}
                    />
                  </div>
                )}
                {/* Subtle right-aligned watermark icon */}
                <Icon
                  className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 ${k.watermark}`}
                />
              </AnimatedCard>
            )
          })}
        </div>

        {/* Charts Row: Fill Level Bar Chart + Condition Donut */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="p-5 lg:col-span-7 rounded-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <BarChart2 className="w-4 h-4" />
                </span>
                <h3 className="font-bold text-sm">Waste Fill Level Across Bins</h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('bins')}
                className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-semibold"
              >
                Inspect Bins <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bins} margin={{ top: 18, right: 8, left: -18, bottom: 2 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.18} vertical={false} />
                  <XAxis dataKey="id" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(v: number) => [`${v}%`, 'Fill Level']}
                    labelFormatter={(l) => {
                      const b = bins.find((x) => x.id === l)
                      return b ? `${b.id} (${b.location_name})` : String(l)
                    }}
                  />
                  <Bar dataKey="fill_level" radius={[6, 6, 0, 0]} maxBarSize={28}>
                    {bins.map((b) => (
                      <Cell key={b.id} fill={conditionHex(b.condition)} />
                    ))}
                    <LabelList
                      dataKey="fill_level"
                      position="top"
                      formatter={(v: number) => `${Math.round(v)}%`}
                      style={{ fontSize: 10, fontWeight: 700, fill: '#64748b' }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-5 lg:col-span-5 rounded-2xl flex flex-col justify-between">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <PieChartIcon className="w-4 h-4" />
              </span>
              <h3 className="font-bold text-sm">Bin Condition Distribution</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-3 my-auto">
              <div className="relative h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={condition_distribution.filter((d) => d.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={44}
                      outerRadius={68}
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
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-display font-extrabold leading-none">
                    {kpis.total_bins}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                    Bins
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                {condition_distribution.map((c) => (
                  <div key={c.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ background: PIE_COLORS[c.name] }}
                      />
                      {CONDITION_RANGES[c.name] ?? c.name}
                    </span>
                    <span className="font-mono font-bold tabular-nums">{c.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>

        {/* Latest Simulation Result Card */}
        <Card className="p-5 rounded-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                <CheckCircle2 className="w-4 h-4" />
              </span>
              <div>
                <h3 className="font-bold text-sm leading-tight">Latest Simulation Result</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {latest_run
                    ? `Cycle: ${latest_run.id} · Completed`
                    : 'No simulation run completed yet. Click Run Simulation above.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              View Details <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40">
              <span className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Route className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-[10px] font-medium text-slate-500">Route</div>
                <div className="text-xs font-bold truncate" title={routePreviewText}>
                  {routePreviewText}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40">
              <span className="w-8 h-8 rounded-lg bg-sky-100 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </span>
              <div>
                <div className="text-[10px] font-medium text-slate-500">Distance</div>
                <div className="text-xs font-bold tabular-nums">
                  {(latest_run?.total_distance ?? 0).toFixed(2)} km
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40">
              <span className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Trash2 className="w-4 h-4" />
              </span>
              <div>
                <div className="text-[10px] font-medium text-slate-500">Collected</div>
                <div className="text-xs font-bold tabular-nums">
                  {latest_run?.collected_bins ?? 0} bins
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40">
              <span className="w-8 h-8 rounded-lg bg-teal-100 dark:bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                <Database className="w-4 h-4" />
              </span>
              <div>
                <div className="text-[10px] font-medium text-slate-500">Volume</div>
                <div className="text-xs font-bold tabular-nums">
                  {(latest_run?.collected_volume ?? 0).toFixed(0)} L
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* RIGHT LIVE RAIL (4 cols) */}
      <div className="xl:col-span-4 space-y-5">
        {/* Intelligent Agents Live Status */}
        <Card className="p-5 rounded-2xl">
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2">
              <Network className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="font-bold text-sm">Intelligent Agents</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('agents')}
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              Details
            </button>
          </div>
          <div className="space-y-2.5">
            {agentCards.map((ag) => {
              const Icon = ag.icon
              return (
                <motion.button
                  key={ag.name}
                  type="button"
                  whileHover={{ x: 2 }}
                  onClick={() => onNavigate('agents')}
                  className={`w-full text-left flex items-center justify-between gap-2.5 p-3 rounded-xl border transition-all ${ag.cardTone}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${ag.iconTone}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                        {ag.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {ag.role}
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-white/90 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-700/50 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Active
                  </span>
                </motion.button>
              )
            })}
          </div>
        </Card>

        {/* Recent Agent Messages Feed */}
        <Card className="p-5 rounded-2xl">
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="font-bold text-sm">Recent Agent Messages</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('communication')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recent_messages.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">
              No messages logged yet. Run a simulation cycle to see live agent communication.
            </div>
          ) : (
            <div className="space-y-2.5">
              {recent_messages.slice(0, 5).map((m) => {
                const style = PERFORMATIVE_PILL[m.performative] ?? PERFORMATIVE_PILL.INFORM
                const timeStr = m.timestamp ? m.timestamp.slice(11, 19) : `#${m.sequence}`
                return (
                  <div
                    key={m.message_id}
                    className="flex items-center justify-between gap-2 text-xs py-1 border-b border-slate-100 dark:border-slate-800/70 last:border-0"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0 ${style.bg}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                        {m.performative}
                      </span>
                      <span className="font-medium text-slate-700 dark:text-slate-200 truncate text-[11px]">
                        {shortAgentName(m.sender)} → {shortAgentName(m.receiver)}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400 shrink-0 tabular-nums">
                      {timeStr}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </Card>

        {/* Collection Route Preview (Colombo Live Map) */}
        <Card className="p-5 rounded-2xl">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="font-bold text-sm">Collection Route (Preview)</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('route')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              Full Map <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <ColomboMap
            bins={mapBins}
            route={latest_run?.route}
            datasetKey={String(data.settings?.active_dataset || 'colombo_central')}
            compact
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] font-medium text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-600" /> Depot
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-red-500" /> Critical
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-orange-500" /> High
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500" /> Moderate
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> Normal
            </span>
          </div>
        </Card>
      </div>
    </div>
  )
}
