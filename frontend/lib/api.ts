/**
 * Typed client for the FastAPI backend. Types mirror backend/app/models/*.py.
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

async function post<T>(path: string, body: unknown, fallbackError: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => null)
    const detail = error?.detail
    // FastAPI returns a string for HTTPException and a list of issues for validation errors (422)
    const message = Array.isArray(detail)
      ? detail.map((d: { msg?: string }) => d.msg).filter(Boolean).join('; ')
      : detail
    throw new Error(message || fallbackError)
  }

  return response.json() as Promise<T>
}

export const errorMessage = (err: unknown, fallback: string) => (err instanceof Error && err.message) || fallback

// ---------- Experiment design ----------

export interface ExperimentDesignRequest {
  description: string
  baseline_rate?: number
  minimum_detectable_effect?: number
  alpha?: number
  power?: number
  expected_daily_traffic?: number
}

export interface ExperimentDesignCard {
  goal: string
  hypothesis: string
  primary_metrics: string[]
  secondary_metrics: string[]
  guardrail_metrics: string[]
  design_type: string
  variants: string
  population: string | null
  randomization_unit: string | null
  traffic_allocation: string | null
  sample_size_per_variant: number | null
  estimated_duration_days: number | null
  notes: string[]
}

export interface ExperimentDesignResponse {
  design_card: ExperimentDesignCard
  llm_explanation: string
}

export const designExperiment = (request: ExperimentDesignRequest) =>
  post<ExperimentDesignResponse>('/api/experiment-design', request, 'Failed to design experiment')

// ---------- A/B test ----------

export type ABMetric = 'ctr' | 'cvr' | 'revenue_per_user' | 'custom'

export interface VariantData {
  name: string
  users: number
  clicks?: number
  orders?: number
  revenue?: number
}

export interface ABTestAnalysisRequest {
  variants: VariantData[]
  overall_metric_type: ABMetric
  /** Expected traffic allocation ratios, e.g. [0.5, 0.5]. Defaults to an equal split. */
  expected_allocation?: number[]
}

export interface VariantResult extends VariantData {
  ctr: number | null
  cvr: number | null
  arpu: number | null
  aov: number | null
}

/** Sign convention: differences are treatment − control. */
export interface ComparisonResult {
  treatment_name: string
  control_name: string
  metric_name: string
  absolute_difference: number
  relative_uplift_percent: number
  p_value: number
  ci_lower: number
  ci_upper: number
  is_significant: boolean
}

export interface ABTestAnalysisResponse {
  structured_results: {
    variants: VariantResult[]
    comparisons: ComparisonResult[]
    primary_metric: ABMetric
    has_srm: boolean
    srm_p_value: number | null
  }
  llm_report_markdown: string
  warnings: string[]
}

export const analyzeABTest = (request: ABTestAnalysisRequest) =>
  post<ABTestAnalysisResponse>('/api/analyze-ab-test', request, 'Failed to analyze A/B test')

// ---------- Causal (DiD / uplift) ----------

export type DiDMetric = 'proportion' | 'mean'

export interface DiDDataPoint {
  group: 'treatment' | 'control'
  period: 'pre' | 'post'
  users: number
  /** Proportion: event count. Mean: average value per user. */
  outcome: number
}

export interface UpliftDataPoint {
  treatment: 0 | 1
  outcome: 0 | 1
  features?: Record<string, number | string>
}

export interface CausalAnalysisRequest {
  mode: 'did' | 'uplift'
  did_data?: { data: DiDDataPoint[]; metric_type: DiDMetric }
  uplift_data?: { data: UpliftDataPoint[] }
}

export interface DiDResult {
  treatment_pre: number
  treatment_post: number
  control_pre: number
  control_post: number
  pre_difference: number
  post_difference: number
  did_estimate: number
  /** CI and p-value are null for mean metrics (variance not identifiable from aggregates). */
  ci_lower: number | null
  ci_upper: number | null
  p_value: number | null
  metric_type: DiDMetric
}

export interface CausalDiDResponse {
  numeric_results: DiDResult
  llm_report_markdown: string
}

export const analyzeDiD = (data: DiDDataPoint[], metric_type: DiDMetric) =>
  post<CausalDiDResponse>(
    '/api/analyze-causal',
    { mode: 'did', did_data: { data, metric_type } } satisfies CausalAnalysisRequest,
    'Failed to analyze DiD experiment',
  )

// ---------- Agent chat ----------

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export type AgentIntent =
  | 'experiment_design'
  | 'ab_test_analysis'
  | 'causal_analysis'
  | 'clarification_needed'
  | 'general_conversation'

export interface AgentChatRequest {
  messages: ChatMessage[]
  conversation_id?: string
  metadata?: Record<string, unknown>
}

export interface AgentChatResponse {
  reply: string
  detected_intent: AgentIntent
  extra?: Record<string, unknown>
}

export const sendAgentChat = (request: AgentChatRequest) =>
  post<AgentChatResponse>('/api/agent-chat', request, 'Failed to send chat message')
