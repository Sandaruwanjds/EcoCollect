import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  CheckCircle2,
  Clock,
  Database,
  Dices,
  Gauge,
  Layers,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Truck,
  Wind,
} from 'lucide-react'
import { AnimatedCard, Card } from '../components/Badges'
import { api } from '../services/api'

interface SettingsPageProps {
  onUpdated: () => void
}

export function SettingsPage({ onUpdated }: SettingsPageProps) {
  const [form, setForm] = useState({
    truck_capacity_litres: 2500,
    collection_threshold: 75,
    odor_threshold: 80,
    odor_min_fill: 50,
    random_seed: 42,
    advance_hours: 6,
  })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    const res = await api.settings()
    const s = res.settings
    setForm({
      truck_capacity_litres: Number(s.truck_capacity_litres ?? 2500),
      collection_threshold: Number(s.collection_threshold ?? 75),
      odor_threshold: Number(s.odor_threshold ?? 80),
      odor_min_fill: Number(s.odor_min_fill ?? 50),
      random_seed: Number(s.random_seed ?? 42),
      advance_hours: Number(s.advance_hours ?? 6),
    })
  }

  useEffect(() => {
    load().catch(() => {})
  }, [])

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setMessage(null)
    try {
      await api.updateSettings(form)
      setMessage('Settings persisted to SQLite database.')
      onUpdated()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  const fields = [
    {
      key: 'truck_capacity_litres' as const,
      label: 'Truck Capacity (Litres)',
      hint: 'Maximum waste volume accepted per dispatch cycle',
      min: 100,
      max: 50000,
      icon: Truck,
      iconBg: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
    },
    {
      key: 'collection_threshold' as const,
      label: 'Collection Threshold (%)',
      hint: 'Fill level above which a bin becomes eligible',
      min: 0,
      max: 100,
      icon: Layers,
      iconBg: 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400',
    },
    {
      key: 'odor_threshold' as const,
      label: 'Odor Risk Threshold (%)',
      hint: 'Odor risk triggering early hygiene collection',
      min: 0,
      max: 100,
      icon: Wind,
      iconBg: 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400',
    },
    {
      key: 'odor_min_fill' as const,
      label: 'Odor Rule Min Fill (%)',
      hint: 'Minimum fill required alongside high odor risk',
      min: 0,
      max: 100,
      icon: Gauge,
      iconBg: 'bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400',
    },
    {
      key: 'random_seed' as const,
      label: 'Default Random Seed',
      hint: 'Ensures deterministic, reproducible test runs',
      min: 0,
      max: 999999,
      icon: Dices,
      iconBg: 'bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400',
    },
    {
      key: 'advance_hours' as const,
      label: 'Advance Time Increment (Hours)',
      hint: 'Default simulated clock step for waste accumulation',
      min: 1,
      max: 168,
      icon: Clock,
      iconBg: 'bg-teal-100 text-teal-600 dark:bg-teal-500/20 dark:text-teal-400',
    },
  ]

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Main Configuration Form */}
      <Card className="p-6 rounded-2xl xl:col-span-8 space-y-5">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Settings className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-base font-bold">System Configuration</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Changes are persisted in the SQLite <code className="font-mono text-emerald-700 dark:text-emerald-400">system_settings</code> table and apply immediately to subsequent agent evaluations and simulation runs.
            </p>
          </div>
        </div>

        <form onSubmit={save} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {fields.map((f, idx) => {
              const Icon = f.icon
              return (
                <AnimatedCard
                  key={f.key}
                  delay={idx * 0.035}
                  className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-700/60 space-y-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${f.iconBg}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-100">{f.label}</div>
                      <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">{f.hint}</div>
                    </div>
                  </div>
                  <input
                    type="number"
                    min={f.min}
                    max={f.max}
                    value={form[f.key]}
                    onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: Number(e.target.value) }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 text-sm font-mono font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </AnimatedCard>
              )
            })}
          </div>

          {message && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-xs font-semibold text-emerald-800 dark:text-emerald-300"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {message}
            </motion.div>
          )}
          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <motion.button
              type="submit"
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-green-600 text-white hover:from-emerald-700 hover:to-green-700 disabled:opacity-50 shadow-sm shadow-emerald-600/20"
            >
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Settings'}
            </motion.button>
            <button
              type="button"
              onClick={async () => {
                await api.reset({ clear_history: false })
                await load()
                setMessage('Environment and settings restored to default values.')
                onUpdated()
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <RotateCcw className="w-4 h-4" /> Restore Defaults
            </button>
          </div>
        </form>
      </Card>

      {/* Right Rail: Live Active Policy Preview */}
      <div className="xl:col-span-4 space-y-5">
        <Card className="p-5 rounded-2xl bg-gradient-to-b from-emerald-50/85 via-white to-white dark:from-emerald-950/40 dark:via-navy-900 dark:to-navy-900 border-emerald-200/70 dark:border-emerald-800/50 space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <h3 className="font-bold text-sm">Active Agent Policy Preview</h3>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="p-3 rounded-xl bg-white/90 dark:bg-slate-800/60 border border-emerald-200/60 dark:border-emerald-800/40">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Reflex Rule 1 · Fill Eligibility
              </div>
              <div className="font-mono font-semibold mt-1 text-slate-800 dark:text-slate-100">
                IF fill_level &gt; {form.collection_threshold}% → COLLECT
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white/90 dark:bg-slate-800/60 border border-amber-200/60 dark:border-amber-800/40">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                Reflex Rule 2 · Hygiene Override
              </div>
              <div className="font-mono font-semibold mt-1 text-slate-800 dark:text-slate-100">
                IF fill ≥ {form.odor_min_fill}% AND odor ≥ {form.odor_threshold}% → COLLECT
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white/90 dark:bg-slate-800/60 border border-violet-200/60 dark:border-violet-800/40">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-400">
                Goal Constraint · Truck Capacity
              </div>
              <div className="font-mono font-semibold mt-1 text-slate-800 dark:text-slate-100">
                committed_load + bin_vol ≤ {form.truck_capacity_litres} L
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-emerald-200/60 dark:border-emerald-800/50 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <Database className="w-4 h-4 text-emerald-600 shrink-0" />
            Stored locally in SQLite with zero external dependencies.
          </div>
        </Card>
      </div>
    </div>
  )
}
