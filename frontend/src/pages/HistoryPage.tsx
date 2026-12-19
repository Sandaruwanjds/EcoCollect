import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { Card, PriorityBadge, StatusBadge } from '../components/Badges'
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
    api.collections({ simulation_id: selectedRunId || undefined }).then((r) => setRecords(r.items)).catch(() => {})
  }, [selectedRunId, history.length])

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-sm">Simulation Runs ({history.length})</h2>
          {selectedRunId && (
            <div className="flex items-center gap-2">
              <a
                href={api.exportUrl('json', selectedRunId)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700"
              >
                <Download className="w-3.5 h-3.5" /> Export JSON
              </a>
              <a
                href={api.exportUrl('csv', selectedRunId)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </a>
            </div>
          )}
        </div>
        {history.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No simulation runs recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-left text-slate-500">
                <tr>
                  <th className="py-2.5 px-4">Run ID</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Mode</th>
                  <th className="py-2.5 px-4">Collected / Deferred</th>
                  <th className="py-2.5 px-4">Volume (L)</th>
                  <th className="py-2.5 px-4">Distance (km)</th>
                  <th className="py-2.5 px-4">Dist Saved</th>
                  <th className="py-2.5 px-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {history.map((h) => (
                  <tr
                    key={h.id}
                    className={selectedRunId === h.id ? 'bg-emerald-50/50 dark:bg-emerald-950/30' : ''}
                  >
                    <td className="py-2.5 px-4 font-mono font-semibold">{h.id}</td>
                    <td className="py-2.5 px-4"><StatusBadge value={h.status} /></td>
                    <td className="py-2.5 px-4">{h.mode}</td>
                    <td className="py-2.5 px-4">{h.collected_bins} / {h.deferred_bins}</td>
                    <td className="py-2.5 px-4">{h.collected_volume.toFixed(1)} L</td>
                    <td className="py-2.5 px-4">{h.total_distance.toFixed(2)} km</td>
                    <td className="py-2.5 px-4 text-emerald-600 font-semibold">
                      {h.distance_saved_vs_baseline_a_pct !== null ? `${h.distance_saved_vs_baseline_a_pct}%` : 'N/A'}
                    </td>
                    <td className="py-2.5 px-4">
                      <button
                        type="button"
                        onClick={() => onSelectRun(h.id)}
                        className="text-emerald-600 hover:underline font-medium"
                      >
                        {selectedRunId === h.id ? 'Selected' : 'Inspect'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="font-semibold text-sm">
            Collection Records {selectedRunId ? `(${selectedRunId})` : '(All Runs)'}
          </h3>
        </div>
        {records.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No collection records found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-left text-slate-500">
                <tr>
                  <th className="py-2.5 px-4">Stop</th>
                  <th className="py-2.5 px-4">Bin</th>
                  <th className="py-2.5 px-4">Location</th>
                  <th className="py-2.5 px-4">Fill Before</th>
                  <th className="py-2.5 px-4">Volume Collected</th>
                  <th className="py-2.5 px-4">Priority</th>
                  <th className="py-2.5 px-4">Simulated Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {records.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 px-4 font-mono">#{r.stop_sequence}</td>
                    <td className="py-2.5 px-4 font-mono font-semibold text-emerald-700 dark:text-emerald-400">{r.bin_id}</td>
                    <td className="py-2.5 px-4">{r.location_name}</td>
                    <td className="py-2.5 px-4">{r.fill_level_before.toFixed(1)}%</td>
                    <td className="py-2.5 px-4 font-semibold">{r.collected_volume.toFixed(1)} L</td>
                    <td className="py-2.5 px-4">
                      <PriorityBadge value={r.priority_level || 'HIGH'} /> ({r.priority_score.toFixed(1)})
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-500">{r.collected_at.replace('T', ' ').slice(0, 16)}</td>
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
