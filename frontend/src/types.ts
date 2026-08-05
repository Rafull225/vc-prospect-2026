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
}

export type TabType = 'dashboard' | 'my-reports' | 'settings' | 'help'
