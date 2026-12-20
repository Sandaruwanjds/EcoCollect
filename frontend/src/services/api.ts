import type {
  AgentInfo,
  AgentMessage,
  BinItem,
  CollectionRecordItem,
  DashboardData,
  ScenarioItem,
  SimulationDetail,
  SimulationMetrics,
  SimulationStatus,
  SimulationSummary,
} from '../types'

const BASE = '/api'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  })
  if (!res.ok) {
    let detail = `Request failed (${res.status})`
    try {
      const body = await res.json()
      if (body?.detail) {
        detail = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail)
      }
    } catch {
      // ignore json parse failure
    }
    throw new Error(detail)
  }
  return res.json() as Promise<T>
}

export const api = {
  health: () => request<Record<string, unknown>>('/health'),
  dashboard: () => request<DashboardData>('/dashboard'),
  bins: () => request<{ count: number; simulated_time: string; items: BinItem[] }>('/bins'),
  updateBin: (id: string, body: Partial<Pick<BinItem, 'fill_level' | 'odor_risk' | 'capacity_litres' | 'waste_type' | 'sensor_status'>>) =>
    request<BinItem>(`/bins/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  agents: () =>
    request<{
      agents: AgentInfo[]
      simulation_status: SimulationStatus
      latest_run_id: string | null
      knowledge_model: Record<string, unknown>
    }>('/agents'),
  messages: (params?: { simulation_id?: string; sender?: string; receiver?: string; performative?: string; limit?: number }) => {
    const q = new URLSearchParams()
    if (params?.simulation_id) q.set('simulation_id', params.simulation_id)
    if (params?.sender) q.set('sender', params.sender)
    if (params?.receiver) q.set('receiver', params.receiver)
    if (params?.performative) q.set('performative', params.performative)
    if (params?.limit) q.set('limit', String(params.limit))
    const qs = q.toString()
    return request<{ count: number; items: AgentMessage[] }>(`/agents/messages${qs ? `?${qs}` : ''}`)
  },
  settings: () =>
    request<{
      settings: Record<string, number | string>
      defaults: Record<string, number | string>
      truck: { id: string; name: string; capacity_litres: number; depot_x: number; depot_y: number; status: string; last_load_litres: number } | null
    }>('/settings'),
  updateSettings: (body: Record<string, number>) =>
    request<{ settings: Record<string, number | string> }>('/settings', { method: 'PUT', body: JSON.stringify(body) }),
  scenarios: () => request<{ items: ScenarioItem[] }>('/simulation/scenarios'),
  datasets: () =>
    request<{
      active_dataset: string
      items: Array<{ key: string; title: string; subtitle: string; zone: string; file: string }>
    }>('/datasets'),
  switchDataset: (dataset: string, runAfter = false) =>
    request<{
      active_dataset: string
      dataset: { key: string; title: string; subtitle: string; zone: string; file: string }
      bins: BinItem[]
      latest_run: SimulationDetail | null
    }>('/simulation/dataset', {
      method: 'POST',
      body: JSON.stringify({ dataset, run_after: runAfter }),
    }),
  runSimulation: (body?: {
    cycles?: number
    advance_hours?: number
    scenario?: string
    truck_capacity_litres?: number
    collection_threshold?: number
    random_seed?: number
  }) =>
    request<{
      run_ids: string[]
      cycles_completed: number
      latest_run: SimulationDetail
      metrics: SimulationMetrics
      runs: SimulationSummary[]
    }>('/simulation/run', { method: 'POST', body: JSON.stringify(body || {}) }),
  stepSimulation: () =>
    request<{
      run_id: string
      stage: { index: number; key: string; title: string; summary: Record<string, unknown>; messages: number }
      completed: boolean
      total_stages: number
      new_messages: AgentMessage[]
      run: SimulationDetail | null
      metrics: SimulationMetrics | null
      simulation_status: SimulationStatus
    }>('/simulation/step', { method: 'POST' }),
  randomize: (seed?: number) =>
    request<{ seed: number; bins: BinItem[] }>('/simulation/randomize', {
      method: 'POST',
      body: JSON.stringify(seed !== undefined ? { seed } : {}),
    }),
  advance: (hours?: number) =>
    request<{ hours_advanced: number; simulated_time: string; bins: BinItem[] }>('/simulation/advance', {
      method: 'POST',
      body: JSON.stringify(hours !== undefined ? { hours } : {}),
    }),
  reset: (body?: { scenario?: string; clear_history?: boolean }) =>
    request<Record<string, unknown>>('/simulation/reset', { method: 'POST', body: JSON.stringify(body || {}) }),
  history: (limit = 50) => request<{ count: number; items: SimulationSummary[] }>(`/simulation/history?limit=${limit}`),
  simulation: (id: string) => request<SimulationDetail>(`/simulation/${id}`),
  simulationRoute: (id: string) => request<Record<string, unknown>>(`/simulation/${id}/route`),
  simulationMetrics: (id: string) => request<{ simulation_id: string; status: string; metrics: SimulationMetrics }>(`/simulation/${id}/metrics`),
  collections: (params?: { simulation_id?: string; bin_id?: string }) => {
    const q = new URLSearchParams()
    if (params?.simulation_id) q.set('simulation_id', params.simulation_id)
    if (params?.bin_id) q.set('bin_id', params.bin_id)
    const qs = q.toString()
    return request<{ count: number; items: CollectionRecordItem[] }>(`/collections${qs ? `?${qs}` : ''}`)
  },
  exportUrl: (format: 'json' | 'csv', simulationId?: string) => {
    const q = new URLSearchParams({ format })
    if (simulationId) q.set('simulation_id', simulationId)
    return `${BASE}/reports/export?${q.toString()}`
  },
}
