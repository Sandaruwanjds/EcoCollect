import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  FileText,
  GitBranch,
  Layers,
  Mail,
  MapPin,
  Network,
  RefreshCw,
  Send,
  Wifi,
} from 'lucide-react'
import { AnimatedCard, Card, PerformativeBadge } from '../components/Badges'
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

  const counts = useMemo(() => {
    const inform = messages.filter((m) => m.performative === 'INFORM' || m.performative === 'FAILURE').length
    const propose = messages.filter((m) => m.performative === 'PROPOSE' || m.performative === 'REQUEST').length
    const confirm = messages.filter(
      (m) => m.performative === 'ACCEPT' || m.performative === 'REJECT' || m.performative === 'CONFIRM',
    ).length
    return { total: messages.length, inform, propose, confirm }
  }, [messages])

  const kpis = [
    {
      label: 'Total Messages',
      value: counts.total,
      icon: Mail,
      cardBg:
        'bg-gradient-to-br from-emerald-50/90 via-white to-green-50/80 dark:from-emerald-950/50 dark:via-navy-900 dark:to-emerald-950/30 border-emerald-200/70 dark:border-emerald-800/50',
      iconBg: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
    },
    {
      label: 'Inform',
      value: counts.inform,
      icon: Send,
      cardBg:
        'bg-gradient-to-br from-sky-50/90 via-white to-blue-50/75 dark:from-sky-950/40 dark:via-navy-900 dark:to-blue-950/30 border-sky-200/70 dark:border-sky-800/40',
      iconBg: 'bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400',
    },
    {
      label: 'Request / Propose',
      value: counts.propose,
      icon: GitBranch,
      cardBg:
        'bg-gradient-to-br from-violet-50/90 via-white to-indigo-50/75 dark:from-violet-950/40 dark:via-navy-900 dark:to-indigo-950/30 border-violet-200/70 dark:border-violet-800/40',
      iconBg: 'bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400',
    },
    {
      label: 'Accept / Confirm',
      value: counts.confirm,
      icon: CheckCircle2,
      cardBg:
        'bg-gradient-to-br from-teal-50/90 via-white to-emerald-50/80 dark:from-teal-950/40 dark:via-navy-900 dark:to-emerald-950/30 border-teal-200/70 dark:border-teal-800/40',
      iconBg: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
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
                  <div className="text-2xl font-display font-extrabold tracking-tight tabular-nums mt-0.5">
                    {k.value}
                  </div>
                </div>
              </div>
            </AnimatedCard>
          )
        })}
      </div>

      {/* Filter Bar */}
      <Card className="p-3.5 rounded-2xl flex flex-wrap items-center gap-3">
        <select
          value={simulationId}
          onChange={(e) => setSimulationId(e.target.value)}
          className="px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80"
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
          className="px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80"
        >
          <option value="">All Senders</option>
          {AGENTS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
        <select
          value={performative}
          onChange={(e) => setPerformative(e.target.value)}
          className="px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80"
        >
          <option value="">All Performatives</option>
          {PERFORMATIVES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={load}
          className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 tabular-nums transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-emerald-600 ${loading ? 'animate-spin' : ''}`} />
          {messages.length} Messages
        </button>
      </Card>

      {/* Middle 2-Column Split: Protocol Sequence Trace + FIPA-ACL Triangle Diagram */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <Card className="p-5 rounded-2xl xl:col-span-7 flex flex-col">
          <div className="flex items-center gap-2 mb-3.5">
            <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="font-bold text-sm">Protocol Sequence Trace</h3>
          </div>
          {messages.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 my-auto">
              No messages logged for the active filter.
            </div>
          ) : (
            <div className="overflow-x-auto max-h-64 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/90 text-left text-[10.5px] uppercase tracking-wider text-slate-500 border-b border-slate-200/80 dark:border-slate-700">
                  <tr>
                    <th className="py-2 px-2.5">#</th>
                    <th className="py-2 px-2.5">Performative</th>
                    <th className="py-2 px-2.5">Sender → Receiver</th>
                    <th className="py-2 px-2.5">Content / Reference</th>
                    <th className="py-2 px-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 tabular-nums">
                  {messages.slice(0, 40).map((m) => (
                    <tr key={m.message_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-2 px-2.5 font-mono text-slate-400">#{m.sequence}</td>
                      <td className="py-2 px-2.5">
                        <PerformativeBadge value={m.performative} />
                      </td>
                      <td className="py-2 px-2.5 font-medium whitespace-nowrap">
                        {m.sender} → {m.receiver}
                      </td>
                      <td className="py-2 px-2.5 text-slate-500 truncate max-w-[140px]">
                        {String(m.content.bin_id || m.content.event || m.content.action || '—')}
                      </td>
                      <td className="py-2 px-2.5 text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {m.processed ? 'Processed' : m.delivered ? 'Delivered' : 'Queued'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Agent Interaction Triangle Diagram */}
        <Card className="p-5 rounded-2xl xl:col-span-5 flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-3">
            <Network className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="font-bold text-sm">Agent Interaction (FIPA-ACL)</h3>
          </div>

          <div className="relative flex flex-col items-center justify-center py-2 my-auto gap-5">
            {/* Top Node: Bin Monitoring Agent */}
            <div className="px-4 py-3 rounded-2xl bg-emerald-50/90 dark:bg-emerald-500/15 border border-emerald-200/80 dark:border-emerald-500/30 text-center w-44 shadow-2xs">
              <Wifi className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mx-auto mb-1" />
              <div className="text-xs font-bold">Bin Monitoring Agent</div>
            </div>

            {/* Diagonal Flow Labels */}
            <div className="w-full flex items-center justify-between px-4 text-[10.5px] font-semibold">
              <div className="text-emerald-700 dark:text-emerald-400 text-left">
                <div>↙ INFORM</div>
                <div className="text-[10px] font-normal text-slate-500">(Bin Status)</div>
              </div>
              <div className="text-sky-700 dark:text-sky-400 text-right">
                <div>INFORM ↖</div>
                <div className="text-[10px] font-normal text-slate-500">(Collected)</div>
              </div>
            </div>

            {/* Bottom Two Nodes + Horizontal Exchange */}
            <div className="w-full grid grid-cols-11 items-center gap-2">
              <div className="col-span-4 p-3 rounded-2xl bg-amber-50/90 dark:bg-amber-500/15 border border-amber-200/80 dark:border-amber-500/30 text-center shadow-2xs">
                <ClipboardList className="w-5 h-5 text-amber-600 dark:text-amber-400 mx-auto mb-1" />
                <div className="text-[11px] font-bold leading-tight">Priority Scheduling Agent</div>
              </div>

              <div className="col-span-3 text-center">
                <div className="text-[10px] font-mono font-bold text-violet-700 dark:text-violet-300">
                  ⇄ PROPOSE
                </div>
                <div className="text-[9.5px] text-slate-500 mt-0.5">ACCEPT / REJECT</div>
              </div>

              <div className="col-span-4 p-3 rounded-2xl bg-violet-50/90 dark:bg-violet-500/15 border border-violet-200/80 dark:border-violet-500/30 text-center shadow-2xs">
                <MapPin className="w-5 h-5 text-violet-600 dark:text-violet-400 mx-auto mb-1" />
                <div className="text-[11px] font-bold leading-tight">Route &amp; Truck Agent</div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Detailed Message Log */}
      <Card className="overflow-hidden rounded-2xl">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
          <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <h3 className="font-bold text-sm">Message Log (Detailed)</h3>
        </div>
        {messages.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No messages recorded for the active filter. Run a simulation cycle to inspect FIPA-ACL payloads.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {messages.map((m) => {
              const open = expanded === m.message_id
              return (
                <div key={m.message_id} className="px-5 py-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <button
                    type="button"
                    onClick={() => setExpanded(open ? null : m.message_id)}
                    className="w-full flex flex-wrap items-center gap-2.5 text-left text-xs tabular-nums"
                  >
                    {open ? (
                      <ChevronDown className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    )}
                    <span className="font-mono text-slate-400 w-7">#{m.sequence}</span>
                    <PerformativeBadge value={m.performative} />
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {m.sender} → {m.receiver}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">[{m.stage}]</span>
                    <span className="font-mono text-[11px] text-slate-400 truncate max-w-[140px]">
                      {m.conversation_id.slice(0, 8)}
                    </span>
                    <span className="ml-auto inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                      <Clock className="w-3 h-3" />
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
                        <pre className="mt-3 p-3.5 rounded-xl bg-navy-950 text-emerald-300 font-mono text-[11px] overflow-x-auto border border-emerald-900/50">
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
