import { useEffect, useMemo, useState } from 'react'
import {
  Check,
  CheckCircle2,
  Database,
  Download,
  Eye,
  FileSearch,
  FileText,
  Layers,
  Route,
  XCircle,
} from 'lucide-react'
import { AnimatedCard, Card, PriorityBadge, StatusBadge } from '../components/Badges'
import { api } from '../services/api'
import type { CollectionRecordItem, SimulationSummary } from '../types'

interface HistoryPageProps {
  history: SimulationSummary[]
  onSelectRun: (runId: string) => void
  selectedRunId?: string | null
}

export function HistoryPage({ history, onSelectRun, selectedRunId }: HistoryPageProps) {
  const [records, setRecords] = useState<CollectionRecordItem[]>([])

  useEffect(() => {
    api
      .collections({ simulation_id: selectedRunId || undefined })
      .then((r) => setRecords(r.items))
      .catch(() => {})
  }, [selectedRunId, history.length])

  const stats = useMemo(() => {
    const total = history.length
    const completed = history.filter((h) => h.status === 'COMPLETED').length
    const aborted = history.filter((h) => h.status === 'ABORTED' || h.status === 'FAILED').length
    const savedVals = history
      .map((h) => h.distance_saved_vs_baseline_a_pct)
      .filter((v): v is number => v !== null && v !== undefined)
    const avgSaved =
      savedVals.length > 0 ? savedVals.reduce((a, b) => a + b, 0) / savedVals.length : null
    return { total, completed, aborted, avgSaved }
  }, [history])

  const kpis = [
    {
      label: 'Simulation Runs',
      value: String(stats.total),
      icon: FileText,
      cardBg:
        'bg-gradient-to-br from-emerald-50/90 via-white to-green-50/80 dark:from-emerald-950/50 dark:via-navy-900 dark:to-emerald-950/30 border-emerald-200/70 dark:border-emerald-800/50',
      iconBg: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
      tone: 'text-slate-900 dark:text-white',
    },
    {
      label: 'Completed',
      value: String(stats.completed),
      icon: CheckCircle2,
      cardBg:
        'bg-gradient-to-br from-teal-50/90 via-white to-emerald-50/80 dark:from-teal-950/40 dark:via-navy-900 dark:to-emerald-950/30 border-teal-200/70 dark:border-teal-800/40',
      iconBg: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
      tone: 'text-slate-900 dark:text-white',
    },
    {
      label: 'Aborted',
      value: String(stats.aborted),
      icon: XCircle,
      cardBg:
        'bg-gradient-to-br from-rose-50/90 via-white to-red-50/75 dark:from-rose-950/40 dark:via-navy-900 dark:to-red-950/30 border-rose-200/70 dark:border-rose-800/40',
      iconBg: 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400',
      tone: 'text-slate-900 dark:text-white',
    },
    {
      label: 'Avg. Distance Saved',
      value: stats.avgSaved !== null ? `${stats.avgSaved.toFixed(2)}%` : 'N/A',
      icon: Route,
      cardBg:
        'bg-gradient-to-br from-violet-50/90 via-white to-indigo-50/75 dark:from-violet-950/40 dark:via-navy-900 dark:to-indigo-950/30 border-violet-200/70 dark:border-violet-800/40',
      iconBg: 'bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400',
      tone: 'text-emerald-700 dark:text-emerald-400',
    },
  ]

  return (
    <div className="space-y-5">
      {/* 4 Pastel Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k, idx) => {
          const Icon = k.icon
          return (
            <AnimatedCard
              key={k.label}
              delay={idx * 0.04}
              className={`p-4 rounded-2xl border ${k.cardBg}`}
            >
              <div className="flex items-center gap-3.5">
                <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${k.iconBg}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">{k.label}</div>
                  <div className={`text-2xl font-display font-extrabold tracking-tight tabular-nums mt-0.5 ${k.tone}`}>
                    {k.value}
                  </div>
                </div>
              </div>
            </AnimatedCard>
          )
        })}
      </div>

      {/* Simulation Runs Table */}
      <Card className="overflow-hidden rounded-2xl">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="font-bold text-sm">Simulation Runs ({history.length})</h2>
          </div>
          {selectedRunId && (
            <div className="flex items-center gap-2">
              <a
                href={api.exportUrl('json', selectedRunId)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs transition-colors"
              >
                <Download className="w-3.5 h-3.5" /> Export JSON
              </a>
              <a
                href={api.exportUrl('csv', selectedRunId)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </a>
            </div>
          )}
        </div>
        {history.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No simulation runs recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50/90 dark:bg-slate-800/70 text-left text-[11px] font-bold text-slate-500 border-b border-slate-200/80 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Run ID</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4">Collected / Deferred</th>
                  <th className="py-3 px-4">Volume (L)</th>
                  <th className="py-3 px-4">Distance (km)</th>
                  <th className="py-3 px-4">Dist Saved</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {history.map((h) => {
                  const isSel = selectedRunId === h.id
                  return (
                    <tr
                      key={h.id}
                      className={`transition-colors ${
                        isSel
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/35'
                          : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                      }`}
                    >
                      <td className="py-3 px-4 font-mono font-bold text-slate-800 dark:text-slate-100">
                        {h.id}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge value={h.status} />
                      </td>
                      <td className="py-3 px-4 font-mono font-medium">{h.mode}</td>
                      <td className="py-3 px-4 font-semibold">
                        {h.collected_bins} / {h.deferred_bins}
                      </td>
                      <td className="py-3 px-4">{h.collected_volume.toFixed(1)} L</td>
                      <td className="py-3 px-4">{h.total_distance.toFixed(2)} km</td>
                      <td className="py-3 px-4 text-emerald-700 dark:text-emerald-400 font-extrabold">
                        {h.distance_saved_vs_baseline_a_pct !== null
                          ? `${h.distance_saved_vs_baseline_a_pct}%`
                          : 'N/A'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onSelectRun(h.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                            isSel
                              ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/30'
                              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                          }`}
                        >
                          {isSel ? <Check className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5 text-slate-400" />}
                          {isSel ? 'Selected' : 'Inspect'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Collection Records Table */}
      <Card className="overflow-hidden rounded-2xl">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
          <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <h3 className="font-bold text-sm">
            Collection Records {selectedRunId ? `(${selectedRunId})` : '(All Runs)'}
          </h3>
        </div>
        {records.length === 0 ? (
          <div className="py-12 px-6 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
              <FileSearch className="w-8 h-8" />
            </div>
            <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
              No collection records found.
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Run a simulation or select another run to view collection records.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50/90 dark:bg-slate-800/70 text-left text-[11px] font-bold text-slate-500 border-b border-slate-200/80 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Stop</th>
                  <th className="py-3 px-4">Bin</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Fill Before</th>
                  <th className="py-3 px-4">Volume Collected</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Simulated Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 font-mono font-bold">#{r.stop_sequence}</td>
                    <td className="py-2.5 px-4 font-mono font-bold text-emerald-700 dark:text-emerald-400">
                      {r.bin_id}
                    </td>
                    <td className="py-2.5 px-4 font-medium">{r.location_name}</td>
                    <td className="py-2.5 px-4">{r.fill_level_before.toFixed(1)}%</td>
                    <td className="py-2.5 px-4 font-bold">{r.collected_volume.toFixed(1)} L</td>
                    <td className="py-2.5 px-4">
                      <PriorityBadge value={r.priority_level || 'HIGH'} /> ({r.priority_score.toFixed(1)})
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-500">
                      {r.collected_at.replace('T', ' ').slice(0, 16)}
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
