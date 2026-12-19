export interface BinItem {
  id: string
  location_name: string
  location_type: string
  location_sensitivity: number
  x: number
  y: number
  waste_type: string
  capacity_litres: number
  fill_level: number
  odor_risk: number
  fill_rate_per_hour: number
  odor_rate_per_hour: number
  estimated_volume: number
  last_collection_at: string
  hours_since_collection: number
  sensor_status: 'ONLINE' | 'FAULTY'
  collection_status: string
  deferral_count: number
  condition: 'NORMAL' | 'MODERATE' | 'HIGH' | 'CRITICAL'
  condition_rule: string
  collection_required: boolean
  eligibility_reason: string
  live_priority_score: number
  live_priority_level: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'SKIPPED'
  live_priority_breakdown: Record<string, number>
  last_priority_score: number | null
  last_priority_level: string | null
  last_assessed_run_id: string | null
}

export interface AgentMessage {
  message_id: string
  simulation_id: string
  sequence: number
  sender: string
  receiver: string
  performative: string
  conversation_id: string
  in_reply_to: string | null
  timestamp: string
  stage: string
  content: Record<string, unknown>
  delivered: boolean
  delivered_at: string | null
  processed: boolean
  processed_at: string | null
}

export interface RouteStop {
  sequence: number
  stop_type: 'DEPOT' | 'BIN'
  bin_id: string | null
  x: number
  y: number
  leg_distance: number
  cumulative_distance: number
  cumulative_load: number
}

export interface RouteData {
  algorithm: string
  total_distance: number
  bin_sequence: string[]
  stops: RouteStop[]
}

export interface ScheduleItem {
  bin_id: string
  conversation_id: string | null
  location_name: string
  fill_level: number | null
  capacity_litres: number | null
  estimated_volume: number | null
  priority: {
    score: number
    level: string
    components: Record<string, number>
    explanation: string
  } | null
  eligible: boolean
  eligibility_reason: string
  rank: number | null
  status: string
  decision_reason: string
  deferral_count: number
}

export interface MethodMetrics {
  name: string
  description: string
  total_distance_km: number
  collection_stops: number
  trips: number
  waste_volume_collected_l: number
  urgent_bins_total: number
  urgent_bins_collected: number
  urgent_coverage_pct: number | null
  eligible_bins_total: number
  eligible_bins_collected: number
  collection_coverage_pct: number | null
  unnecessary_stops: number
  deferred_urgent_bins: string[]
  available_capacity_l: number
  truck_utilization_pct: number | null
  distance_per_litre_km: number | null
  collected_bins: string[]
  trip_details?: Array<{ trip: number; bins: string[]; volume: number; utilization_pct: number | null }>
}

export interface SimulationMetrics {
  urgent_bins: string[]
  eligible_bins: string[]
  proposed: MethodMetrics
  baseline_a: MethodMetrics
  baseline_b: MethodMetrics
  comparison: {
    distance_saved_vs_baseline_a_pct: number | null
    distance_saved_vs_baseline_b_pct: number | null
    stops_avoided_vs_baseline_a: number
    volume_difference_vs_baseline_a_l: number
    urgent_coverage_proposed_pct: number | null
    urgent_coverage_baseline_a_pct: number | null
    note: string
  }
  routes: {
    proposed: RouteData
    baseline_a: RouteData
    baseline_b: RouteData
  }
}

export interface SimulationSummary {
  id: string
  status: string
  mode: string
  cycle_index: number
  batch_id: string | null
  current_stage: number
  random_seed: number
  simulated_time: string
  started_at: string
  completed_at: string | null
  truck_capacity_litres: number | null
  collection_threshold: number | null
  total_distance: number
  collected_volume: number
  collected_bins: number
  deferred_bins: number
  eligible_bins: number
  truck_utilization: number
  distance_saved_vs_baseline_a_pct: number | null
  urgent_coverage_pct: number | null
  error: string | null
}

export interface SimulationDetail extends SimulationSummary {
  settings: Record<string, unknown>
  initial_snapshot: Array<Record<string, unknown>>
  final_snapshot: Array<Record<string, unknown>>
  schedule: ScheduleItem[]
  decisions: Array<{
    agent: string
    subject: string
    decision: string
    explanation: string
    timestamp: string
    data?: Record<string, unknown>
  }>
  agent_summaries: Record<string, AgentLiveSummary>
  stage_log: Array<{
    index: number
    key: string
    title: string
    started_at: string
    completed_at: string
    summary: Record<string, unknown>
    messages: number
  }>
  route: RouteData
  message_count: number
  metrics?: SimulationMetrics
}

export interface AgentLiveSummary {
  name: string
  state: string
  messages_sent: number
  messages_received: number
  duplicates_ignored: number
  decision_count: number
  latest_decision: {
    subject: string
    decision: string
    explanation: string
    timestamp: string
  } | null
}

export interface AgentInfo extends AgentLiveSummary {
  display_name: string
  architecture: string
  goal: string
  reasoning_method: string
  perceptions: string[]
  actions: string[]
  peas: {
    performance: string
    environment: string
    actuators: string
    sensors: string
  }
}

export interface DashboardData {
  kpis: {
    total_bins: number
    critical_bins: number
    collection_required: number
    collected_bins: number
    active_agents: number
    truck_utilization: number
    collection_distance: number
    deferred_requests: number
  }
  bins: BinItem[]
  condition_distribution: Array<{ name: string; value: number }>
  priority_distribution: Array<{ name: string; value: number }>
  latest_run: SimulationDetail | null
  latest_metrics: SimulationMetrics | null
  recent_messages: AgentMessage[]
  settings: Record<string, unknown>
  simulation_status: SimulationStatus
  dataset_notice: string
}

export interface SimulationStatus {
  busy: boolean
  stages: Array<{ index: number; key: string; title: string }>
  active_run: {
    run_id: string
    mode: string
    completed_stages: number
    next_stage: { index: number; key: string; title: string } | null
    stage_log: Array<{ index: number; key: string; title: string; summary: Record<string, unknown>; messages: number }>
    agents: AgentLiveSummary[]
  } | null
}

export interface ScenarioItem {
  key: string
  title: string
  description: string
  truck_capacity_litres: number
  recommended: { cycles: number; advance_hours: number }
}

export interface CollectionRecordItem {
  id: number
  simulation_id: string
  bin_id: string
  location_name: string
  truck_id: string
  stop_sequence: number
  collected_volume: number
  fill_level_before: number
  odor_risk_before: number
  priority_score: number
  priority_level: string
  collected_at: string
}
