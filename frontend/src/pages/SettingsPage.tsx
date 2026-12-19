import { useEffect, useState } from 'react'
import { RotateCcw, Save } from 'lucide-react'
import { Card } from '../components/Badges'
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

  return (
    <Card className="p-6 max-w-2xl">
      <h2 className="text-base font-semibold">System Configuration</h2>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
        Changes are persisted in the SQLite <code className="font-mono">system_settings</code> table and apply immediately to subsequent agent evaluations and simulation runs.
      </p>

      <form onSubmit={save} className="mt-5 space-y-4 text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1">
            <span className="text-xs font-medium">Truck Capacity (Litres)</span>
            <input
              type="number"
              min={100}
              max={50000}
              value={form.truck_capacity_litres}
              onChange={(e) => setForm((f) => ({ ...f, truck_capacity_litres: Number(e.target.value) }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-medium">Collection Threshold (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={form.collection_threshold}
              onChange={(e) => setForm((f) => ({ ...f, collection_threshold: Number(e.target.value) }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-medium">Odor Risk Threshold (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={form.odor_threshold}
              onChange={(e) => setForm((f) => ({ ...f, odor_threshold: Number(e.target.value) }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-medium">Odor Rule Min Fill (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={form.odor_min_fill}
              onChange={(e) => setForm((f) => ({ ...f, odor_min_fill: Number(e.target.value) }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-medium">Default Random Seed</span>
            <input
              type="number"
              min={0}
              value={form.random_seed}
              onChange={(e) => setForm((f) => ({ ...f, random_seed: Number(e.target.value) }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-medium">Advance Time Increment (Hours)</span>
            <input
              type="number"
              min={1}
              max={168}
              value={form.advance_hours}
              onChange={(e) => setForm((f) => ({ ...f, advance_hours: Number(e.target.value) }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </label>
        </div>

        {message && (
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-700 dark:text-emerald-300">
            {message}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="flex flex-wrap gap-2.5 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Save className="w-4 h-4" /> Save Settings
          </button>
          <button
            type="button"
            onClick={async () => {
              await api.reset({ clear_history: false })
              await load()
              setMessage('Environment and settings restored to default values.')
              onUpdated()
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RotateCcw className="w-4 h-4" /> Restore Defaults
          </button>
        </div>
      </form>
    </Card>
  )
}
