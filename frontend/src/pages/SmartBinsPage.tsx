import { useMemo, useState } from 'react'
import { Edit3, Save, Search, X } from 'lucide-react'
import { Card, ConditionBadge, StatusBadge, fillBarColor } from '../components/Badges'
import { api } from '../services/api'
import type { BinItem } from '../types'

interface SmartBinsPageProps {
  bins: BinItem[]
  onUpdated: () => void
}

export function SmartBinsPage({ bins, onUpdated }: SmartBinsPageProps) {
  const [search, setSearch] = useState('')
  const [conditionFilter, setConditionFilter] = useState('ALL')
  const [sortBy, setSortBy] = useState<'id' | 'fill_desc' | 'odor_desc' | 'priority_desc'>('id')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<{ fill_level: number; odor_risk: number; sensor_status: 'ONLINE' | 'FAULTY' }>({
    fill_level: 0,
    odor_risk: 0,
    sensor_status: 'ONLINE',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = bins.filter((b) => {
      if (conditionFilter !== 'ALL' && b.condition !== conditionFilter) return false
      if (!q) return true
      return (
        b.id.toLowerCase().includes(q) ||
        b.location_name.toLowerCase().includes(q) ||
        b.waste_type.toLowerCase().includes(q)
      )
    })
    return [...list].sort((a, b) => {
      if (sortBy === 'fill_desc') return b.fill_level - a.fill_level
      if (sortBy === 'odor_desc') return b.odor_risk - a.odor_risk
      if (sortBy === 'priority_desc') return b.live_priority_score - a.live_priority_score
      return a.id.localeCompare(b.id)
    })
  }, [bins, search, conditionFilter, sortBy])

  const startEdit = (b: BinItem) => {
    setError(null)
    setEditingId(b.id)
    setDraft({ fill_level: b.fill_level, odor_risk: b.odor_risk, sensor_status: b.sensor_status })
  }

  const saveEdit = async (id: string) => {
    setSaving(true)
    setError(null)
    try {
      await api.updateBin(id, draft)
      setEditingId(null)
      onUpdated()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update bin')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <Card className="p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by bin ID, location or waste type..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          />
        </div>
        <select
          value={conditionFilter}
          onChange={(e) => setConditionFilter(e.target.value)}
          className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
        >
          <option value="ALL">All Conditions</option>
          <option value="CRITICAL">Critical (≥95%)</option>
          <option value="HIGH">High (&gt;75%)</option>
          <option value="MODERATE">Moderate (50–75%)</option>
          <option value="NORMAL">Normal (&lt;50%)</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
        >
          <option value="id">Sort: Bin ID</option>
          <option value="fill_desc">Sort: Fill Level (High → Low)</option>
          <option value="odor_desc">Sort: Odor Risk (High → Low)</option>
          <option value="priority_desc">Sort: Priority Score</option>
        </select>
      </Card>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Bin Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((b) => {
          const isEditing = editingId === b.id
          return (
            <Card key={b.id} className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm text-emerald-700 dark:text-emerald-400">{b.id}</span>
                      <ConditionBadge value={b.condition} />
                    </div>
                    <h3 className="font-semibold text-base mt-0.5">{b.location_name}</h3>
                    <div className="text-xs text-slate-500">
                      {b.waste_type} • ({b.x}, {b.y}) km • Sensitivity {b.location_sensitivity}
                    </div>
                  </div>
                  <StatusBadge value={b.collection_status} />
                </div>

                {/* Fill visualization */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-500">Waste Fill Level</span>
                    <span className="font-semibold">
                      {b.fill_level.toFixed(1)}% ({b.estimated_volume.toFixed(1)} / {b.capacity_litres} L)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${fillBarColor(b.fill_level)}`}
                      style={{ width: `${Math.min(100, Math.max(0, b.fill_level))}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                    <div className="text-slate-500">Odor Risk</div>
                    <div className="font-semibold mt-0.5">{b.odor_risk.toFixed(0)}%</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                    <div className="text-slate-500">Waiting</div>
                    <div className="font-semibold mt-0.5">{b.hours_since_collection.toFixed(0)} h</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                    <div className="text-slate-500">Priority</div>
                    <div className="font-semibold mt-0.5">{b.live_priority_score.toFixed(1)}</div>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {b.condition_rule}. {b.eligibility_reason}.
                </p>

                {isEditing && (
                  <div className="p-3 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <label className="font-medium">Fill Level ({draft.fill_level}%)</label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={draft.fill_level}
                        onChange={(e) => setDraft((d) => ({ ...d, fill_level: Number(e.target.value) }))}
                        className="w-36 accent-emerald-600"
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <label className="font-medium">Odor Risk ({draft.odor_risk}%)</label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={draft.odor_risk}
                        onChange={(e) => setDraft((d) => ({ ...d, odor_risk: Number(e.target.value) }))}
                        className="w-36 accent-emerald-600"
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <label className="font-medium">Sensor Status</label>
                      <select
                        value={draft.sensor_status}
                        onChange={(e) => setDraft((d) => ({ ...d, sensor_status: e.target.value as 'ONLINE' | 'FAULTY' }))}
                        className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value="ONLINE">ONLINE</option>
                        <option value="FAULTY">FAULTY</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className={`text-xs font-medium ${b.sensor_status === 'ONLINE' ? 'text-emerald-600' : 'text-purple-600'}`}>
                  Sensor: {b.sensor_status}
                </span>
                {isEditing ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs border border-slate-200 dark:border-slate-700"
                    >
                      <X className="w-3.5 h-3.5" /> Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => saveEdit(b.id)}
                      disabled={saving}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      <Save className="w-3.5 h-3.5" /> Save
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => startEdit(b)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit Sensor
                  </button>
                )}
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
