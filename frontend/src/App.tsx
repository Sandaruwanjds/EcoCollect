import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { DashboardLayout, type PageKey } from './layouts/DashboardLayout'
import { useTheme } from './hooks/useTheme'
import { api } from './services/api'
import type { AgentInfo, DashboardData, SimulationDetail, SimulationMetrics, SimulationSummary } from './types'
import { OverviewPage } from './pages/OverviewPage'
import { SmartBinsPage } from './pages/SmartBinsPage'
import { AgentsPage } from './pages/AgentsPage'
import { SchedulePage } from './pages/SchedulePage'
import { RoutePage } from './pages/RoutePage'
import { CommunicationPage } from './pages/CommunicationPage'
import { SimulationLabPage } from './pages/SimulationLabPage'
import { AnalyticsPage } from './pages/AnalyticsPage'
import { HistoryPage } from './pages/HistoryPage'
import { SettingsPage } from './pages/SettingsPage'
import { AboutPage } from './pages/AboutPage'

export default function App() {
  const { dark, toggle } = useTheme()
  const [page, setPage] = useState<PageKey>('overview')
  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [agents, setAgents] = useState<AgentInfo[]>([])
  const [history, setHistory] = useState<SimulationSummary[]>([])
  const [selectedRun, setSelectedRun] = useState<SimulationDetail | null>(null)
  const [selectedMetrics, setSelectedMetrics] = useState<SimulationMetrics | null>(null)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refreshAll = useCallback(async () => {
    try {
      setError(null)
      const [dash, ag, hist] = await Promise.all([api.dashboard(), api.agents(), api.history(50)])
      setDashboard(dash)
      setAgents(ag.agents)
      setHistory(hist.items)
      setSelectedRun(dash.latest_run)
      setSelectedMetrics(dash.latest_metrics)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to reach EcoCollect backend API')
    }
  }, [])

  useEffect(() => {
    refreshAll()
  }, [refreshAll])

  const handleRunSimulation = async () => {
    setRunning(true)
    setError(null)
    try {
      await api.runSimulation({})
      await refreshAll()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Simulation failed')
    } finally {
      setRunning(false)
    }
  }

  const handleSelectRun = async (runId: string) => {
    try {
      const [detail, met] = await Promise.all([api.simulation(runId), api.simulationMetrics(runId)])
      setSelectedRun(detail)
      setSelectedMetrics(met.metrics)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load run')
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <DashboardLayout
        page={page}
        onNavigate={setPage}
        dark={dark}
        onToggleTheme={toggle}
        simulatedTime={String(dashboard?.settings?.simulated_time || '')}
      >
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-center justify-between">
            <span>{error}</span>
            <button type="button" onClick={refreshAll} className="underline font-semibold ml-3">
              Retry
            </button>
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={page}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            {page === 'overview' && (
              <OverviewPage
                data={dashboard}
                running={running}
                onRunSimulation={handleRunSimulation}
                onRefresh={refreshAll}
                onNavigate={setPage}
              />
            )}
            {page === 'bins' && <SmartBinsPage bins={dashboard?.bins ?? []} onUpdated={refreshAll} />}
            {page === 'agents' && <AgentsPage agents={agents} status={dashboard?.simulation_status ?? null} />}
            {page === 'schedule' && <SchedulePage run={selectedRun} />}
            {page === 'route' && (
              <RoutePage
                bins={dashboard?.bins ?? []}
                run={selectedRun}
                metrics={selectedMetrics}
                running={running}
                activeDataset={String(dashboard?.settings?.active_dataset || 'colombo_central')}
                onRunSimulation={handleRunSimulation}
                onRefresh={refreshAll}
              />
            )}
            {page === 'communication' && <CommunicationPage history={history} latestRunId={selectedRun?.id} />}
            {page === 'lab' && (
              <SimulationLabPage
                settings={dashboard?.settings ?? {}}
                status={dashboard?.simulation_status ?? null}
                bins={dashboard?.bins ?? []}
                latestRun={selectedRun}
                onChanged={refreshAll}
              />
            )}
            {page === 'analytics' && <AnalyticsPage metrics={selectedMetrics} runId={selectedRun?.id} />}
            {page === 'history' && (
              <HistoryPage history={history} onSelectRun={handleSelectRun} selectedRunId={selectedRun?.id} />
            )}
            {page === 'settings' && <SettingsPage onUpdated={refreshAll} />}
            {page === 'about' && <AboutPage />}
          </motion.div>
        </AnimatePresence>
      </DashboardLayout>
    </MotionConfig>
  )
}
