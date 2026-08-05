export interface MarketAnalysis {
  tam_usd_billions: number
  cagr_percent: number
  key_drivers: string[]
  risk_factors: string[]
}

export interface Incumbent { name: string; weakness: string }

export interface CompetitiveLandscape {
  incumbents: Incumbent[]
  white_space_opportunity: string
}

export interface FounderEdge {
  skills_alignment: string
  moat_type: string
  unfair_advantages: string[]
}

export interface GoToMarket {
  primary_channel: string
  customer_segments: string[]
  land_and_expand: string
}

export interface UnitEconomics {
  ltv_usd: number
  cac_usd: number
  ltv_to_cac_ratio: number
}

export interface FinancialProjections {
  year_1_arr_usd: number
  year_3_arr_usd: number
  break_even_months: number
  unit_economics: UnitEconomics
}

export interface InvestmentRecommendation {
  verdict: 'STRONG BUY' | 'BUY' | 'HOLD' | 'PASS'
  rationale: string
  suggested_check_size_usd: number
  target_ownership_percent: number
}

export interface MarketMetric {
  year: string
  tam: number
  projected_revenue: number
}

export interface ThesisReport {
  executive_summary: string
  market_analysis: MarketAnalysis
  competitive_landscape: CompetitiveLandscape
  founder_edge: FounderEdge
  go_to_market: GoToMarket
  financial_projections: FinancialProjections
  investment_recommendation: InvestmentRecommendation
  market_metrics_chart: MarketMetric[]
}

export interface ApiResponse {
  id: string
  niche: string
  skills: string
  report: ThesisReport
  created_at: string
  /** False when the backend could not save the report; see `warning`. */
  persisted?: boolean
  warning?: string | null
}

export type TabType = 'dashboard' | 'my-reports' | 'settings' | 'help'

// The report is rendered field-by-field, so a payload with a missing section
// throws during render and blanks the whole app. Validate before rendering.
const REPORT_SECTIONS: (keyof ThesisReport)[] = [
  'executive_summary', 'market_analysis', 'competitive_landscape', 'founder_edge',
  'go_to_market', 'financial_projections', 'investment_recommendation', 'market_metrics_chart',
]

export const isApiResponse = (value: unknown): value is ApiResponse => {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  if (typeof v.id !== 'string' || typeof v.niche !== 'string' || typeof v.skills !== 'string') return false
  if (typeof v.created_at !== 'string') return false
  const report = v.report
  if (typeof report !== 'object' || report === null) return false
  const r = report as Record<string, unknown>
  if (!REPORT_SECTIONS.every(section => r[section] !== undefined && r[section] !== null)) return false
  const market = r.market_analysis as Record<string, unknown>
  const comp = r.competitive_landscape as Record<string, unknown>
  const edge = r.founder_edge as Record<string, unknown>
  const gtm = r.go_to_market as Record<string, unknown>
  const fin = r.financial_projections as Record<string, unknown>
  return (
    Array.isArray(market.key_drivers) && Array.isArray(market.risk_factors) &&
    Array.isArray(comp.incumbents) && Array.isArray(edge.unfair_advantages) &&
    Array.isArray(gtm.customer_segments) && Array.isArray(r.market_metrics_chart) &&
    typeof fin.unit_economics === 'object' && fin.unit_economics !== null &&
    typeof (fin.unit_economics as Record<string, unknown>).ltv_to_cac_ratio === 'number'
  )
}
