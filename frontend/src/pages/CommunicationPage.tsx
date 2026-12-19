import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, ChevronRight, RefreshCw } from 'lucide-react'
import { Card, PerformativeBadge } from '../components/Badges'
import { api } from '../services/api'
import type { AgentMessage, SimulationSummary } from '../types'

interface CommunicationPageProps {
  history: SimulationSummary[]
  latestRunId?: string | null
}

const AGENTS = ['BinMonitorAgent', 'SchedulerAgent', 'RouteTruckAgent']
const PERFORMATIVES = ['INFORM', 'PROPOSE', 'ACCEPT', 'REJECT', 'REQUEST', 'CONFIRM', 'FAILURE']

export function CommunicationPage({ history, latestRunId }: CommunicationPageProps) {
  const [simulationId, setSimulationId] = useState<string>(latestRunId || '')
  const [sender, setSender] = useState('')
  const [performative, setPerformative] = useState('')
  const [messages, setMessages] = useState<AgentMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)

  useEffect(() => {
    if (!simulationId && latestRunId) setSimulationId(latestRunId)
  }, [latestRunId, simulationId])

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.messages({
        simulation_id: simulationId || undefined,
        sender: sender || undefined,
        performative: performative || undefined,
        limit: 300,
      })
      setMessages(res.items)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simulationId, sender, performative])

  return (
    <div className="space-y-5">
      <Card className="p-4 flex flex-wrap items-center gap-3">
        <select
          value={simulationId}
          onChange={(e) => setSimulationId(e.target.value)}
          className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70"
        >
          <option value="">All Simulation Runs</option>
          {history.map((h) => (
            <option key={h.id} value={h.id}>
              {h.id} ({h.status} · {h.collected_bins} collected)
            </option>
          ))}
        </select>
        <select
          value={sender}
          onChange={(e) => setSender(e.target.value)}
          className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70"
        >
          <option value="">All Senders</option>
          {AGENTS.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        <select
          value={performative}
          onChange={(e) => setPerformative(e.target.value)}
          className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70"
        >
          <option value="">All Performatives</option>
          {PERFORMATIVES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={load}
          className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 tabular-nums"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> {messages.length} Messages
        </button>
      </Card>

      {messages.length > 0 && (
        <Card className="p-5">
          <h3 className="font-bold text-sm mb-3">Protocol Sequence Trace</h3>
          <div className="grid grid-cols-3 text-center text-[11px] font-mono font-semibold text-slate-500 pb-2 border-b border-slate-200/80 dark:border-slate-800">
            <div>BinMonitorAgent</div>
            <div>SchedulerAgent</div>
            <div>RouteTruckAgent</div>
          </div>
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70 text-[11px]">
            {messages.slice(0, 40).map((m) => {
              const sIdx = AGENTS.indexOf(m.sender)
              const rIdx = AGENTS.indexOf(m.receiver)
              const dir = sIdx < rIdx ? '→' : '←'
              return (
                <div key={m.message_id} className="py-1.5 flex items-center gap-2.5 tabular-nums">
                  <span className="w-7 font-mono text-slate-400">#{m.sequence}</span>
                  <PerformativeBadge value={m.performative} />
                  <span className="font-medium">
                    {m.sender} {dir} {m.receiver}
                  </span>
                  <span className="text-slate-500 truncate">
                    {String(m.content.bin_id || m.content.event || m.content.action || '')}
                  </span>
                  <span className="ml-auto font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                    {m.processed ? 'processed' : m.delivered ? 'delivered' : 'queued'}
                  </span>
                </div>
              )
            })}
          </div>
        </Card>
      )}

      <Card className="overflow-hidden">
        {messages.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No messages recorded for the active filter. Run a simulation cycle to inspect FIPA-ACL payloads.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {messages.map((m) => {
              const open = expanded === m.message_id
              return (
                <div key={m.message_id} className="p-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <button
                    type="button"
                    onClick={() => setExpanded(open ? null : m.message_id)}
                    className="w-full flex flex-wrap items-center gap-2.5 text-left text-xs tabular-nums"
                  >
                    {open ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                    <span className="font-mono text-slate-400 w-7">#{m.sequence}</span>
                    <PerformativeBadge value={m.performative} />
                    <span className="font-semibold">
                      {m.sender} → {m.receiver}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">[{m.stage}]</span>
                    <span className="font-mono text-[11px] text-slate-400 truncate max-w-[160px]">
                      {m.conversation_id.slice(0, 8)}
                    </span>
                    <span className="ml-auto font-mono text-[11px] text-slate-400">
                      {m.timestamp.slice(11, 23)}
                    </span>
                  </button>
                  <AnimatePresence>
                    {open && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <pre className="mt-3 p-3.5 rounded-lg bg-navy-950 text-emerald-300 font-mono text-[11px] overflow-x-auto border border-slate-800">
                          {JSON.stringify(m, null, 2)}
                        </pre>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        )}
      </Card>
    </div>
  )
}
