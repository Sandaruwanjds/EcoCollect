import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { MapPin, Save, Search, SlidersHorizontal, X } from 'lucide-react'
import { AnimatedCard, Card, ConditionBadge, StatusBadge, fillBarColor } from '../components/Badges'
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
      <Card className="p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search bin ID, location or waste stream..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          />
        </div>
        <select
          value={conditionFilter}
          onChange={(e) => setConditionFilter(e.target.value)}
          className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70"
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
          className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70"
        >
          <option value="id">Sort: Bin ID</option>
          <option value="fill_desc">Sort: Fill Level</option>
          <option value="odor_desc">Sort: Odor Risk</option>
          <option value="priority_desc">Sort: Priority Score</option>
        </select>
      </Card>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((b, idx) => {
          const isEditing = editingId === b.id
          return (
            <AnimatedCard key={b.id} delay={idx * 0.03} className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs text-emerald-700 dark:text-emerald-400">{b.id}</span>
                      <ConditionBadge value={b.condition} />
                    </div>
                    <h3 className="font-bold text-[15px] mt-1">{b.location_name}</h3>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                      <MapPin className="w-3 h-3" />
                      <span>({b.x}, {b.y}) km</span>
                      <span>·</span>
                      <span>{b.waste_type}</span>
                      <span>·</span>
                      <span>Sens. {b.location_sensitivity}</span>
                    </div>
                  </div>
                  <StatusBadge value={b.collection_status} />
                </div>

                {/* Animated fill bar */}
                <div>
                  <div className="flex justify-between text-xs mb-1.5 tabular-nums">
                    <span className="text-slate-500">Fill Level</span>
                    <span className="font-semibold">
                      {b.fill_level.toFixed(1)}% <span className="text-slate-400 font-normal">({b.estimated_volume.toFixed(0)}/{b.capacity_litres} L)</span>
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, Math.max(0, b.fill_level))}%` }}
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      className={`h-full rounded-full ${fillBarColor(b.fill_level)}`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                  <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">Odor</div>
                    <div className="font-semibold mt-0.5">{b.odor_risk.toFixed(0)}%</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">Wait</div>
                    <div className="font-semibold mt-0.5">{b.hours_since_collection.toFixed(0)} h</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">Score</div>
                    <div className="font-semibold mt-0.5">{b.live_priority_score.toFixed(1)}</div>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {b.eligibility_reason}.
                </p>

                {isEditing && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <label className="font-medium">Fill ({draft.fill_level}%)</label>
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
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <label className="font-medium">Odor ({draft.odor_risk}%)</label>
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
                      <label className="font-medium">Sensor</label>
                      <select
                        value={draft.sensor_status}
                        onChange={(e) => setDraft((d) => ({ ...d, sensor_status: e.target.value as 'ONLINE' | 'FAULTY' }))}
                        className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                      >
                        <option value="ONLINE">ONLINE</option>
                        <option value="FAULTY">FAULTY</option>
                      </select>
                    </div>
                  </motion.div>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <span className={`w-1.5 h-1.5 rounded-full ${b.sensor_status === 'ONLINE' ? 'bg-emerald-500' : 'bg-purple-500'}`} />
                  {b.sensor_status}
                </span>
                {isEditing ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs border border-slate-200 dark:border-slate-700"
                    >
                      <X className="w-3.5 h-3.5" /> Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => saveEdit(b.id)}
                      disabled={saving}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      <Save className="w-3.5 h-3.5" /> Save
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => startEdit(b)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" /> Adjust Sensor
                  </button>
                )}
              </div>
            </AnimatedCard>
          )
        })}
      </div>
    </div>
  )
}
