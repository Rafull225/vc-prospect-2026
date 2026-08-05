/**
 * VC-PROSPECT 2026 — Main Application
 * React + Vite + Tailwind CSS + Recharts + Lucide
 * Production-ready for Vercel deployment
 */

import { useState, useCallback, useRef, useEffect } from 'react'
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts'
import {
  Sparkles, TrendingUp, Shield, Target, DollarSign,
  BarChart2, Users, Zap, ChevronRight, AlertCircle,
  CheckCircle2, Clock, Building2, Lightbulb, Trophy,
  Activity, ArrowRight, LayoutDashboard, FileText,
  Settings, HelpCircle, Rocket, Star, Copy, Download,
  Printer, Layers, Check,
} from 'lucide-react'
import clsx from 'clsx'

// ── Types ──────────────────────────────────────────────────

interface MarketAnalysis {
  tam_usd_billions: number
  cagr_percent: number
  key_drivers: string[]
  risk_factors: string[]
}

interface Incumbent { name: string; weakness: string }

interface CompetitiveLandscape {
  incumbents: Incumbent[]
  white_space_opportunity: string
}

interface FounderEdge {
  skills_alignment: string
  moat_type: string
  unfair_advantages: string[]
}

interface GoToMarket {
  primary_channel: string
  customer_segments: string[]
  land_and_expand: string
}

interface UnitEconomics {
  ltv_usd: number
  cac_usd: number
  ltv_to_cac_ratio: number
}

interface FinancialProjections {
  year_1_arr_usd: number
  year_3_arr_usd: number
  break_even_months: number
  unit_economics: UnitEconomics
}

interface InvestmentRecommendation {
  verdict: 'STRONG BUY' | 'BUY' | 'HOLD' | 'PASS'
  rationale: string
  suggested_check_size_usd: number
  target_ownership_percent: number
}

interface MarketMetric {
  year: string
  tam: number
  projected_revenue: number
}

interface ThesisReport {
  executive_summary: string
  market_analysis: MarketAnalysis
  competitive_landscape: CompetitiveLandscape
  founder_edge: FounderEdge
  go_to_market: GoToMarket
  financial_projections: FinancialProjections
  investment_recommendation: InvestmentRecommendation
  market_metrics_chart: MarketMetric[]
}

interface ApiResponse {
  id: string
  niche: string
  skills: string
  report: ThesisReport
  created_at: string
  persisted?: boolean
  warning?: string | null
}

// ── Response Validation ────────────────────────────────────
// The report is rendered field-by-field, so a payload with a missing section
// would throw during render and blank the whole app. Validate up front and
// report the problem instead.
const REPORT_SECTIONS: (keyof ThesisReport)[] = [
  'executive_summary', 'market_analysis', 'competitive_landscape', 'founder_edge',
  'go_to_market', 'financial_projections', 'investment_recommendation', 'market_metrics_chart',
]

const isApiResponse = (value: unknown): value is ApiResponse => {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  if (typeof v.id !== 'string' || typeof v.niche !== 'string' || typeof v.skills !== 'string') return false
  if (typeof v.created_at !== 'string') return false
  const report = v.report
  if (typeof report !== 'object' || report === null) return false
  const r = report as Record<string, unknown>
  if (!REPORT_SECTIONS.every(section => r[section] !== undefined && r[section] !== null)) return false
  const market = r.market_analysis as Record<string, unknown>
  const fin = r.financial_projections as Record<string, unknown>
  const comp = r.competitive_landscape as Record<string, unknown>
  const edge = r.founder_edge as Record<string, unknown>
  const gtm = r.go_to_market as Record<string, unknown>
  return (
    Array.isArray(market.key_drivers) && Array.isArray(market.risk_factors) &&
    Array.isArray(comp.incumbents) && Array.isArray(edge.unfair_advantages) &&
    Array.isArray(gtm.customer_segments) && Array.isArray(r.market_metrics_chart) &&
    typeof fin.unit_economics === 'object' && fin.unit_economics !== null &&
    typeof (fin.unit_economics as Record<string, unknown>).ltv_to_cac_ratio === 'number'
  )
}

type TabType = 'dashboard' | 'my-reports' | 'settings' | 'help'

// Preset examples for instant testing
const PRESETS = [
  {
    niche: 'AI-powered legal document automation for SMBs in Latin America',
    skills: '10yr BigLaw attorney, ex-Stripe PM, NLP engineer, Spanish fluent',
    label: '🤖 AI Legal LatAm',
  },
  {
    niche: 'Cross-border B2B instant payment settlement using stablecoins',
    skills: 'Ex-Visa Payments Lead, Rust protocol dev, YC alum, LatAm finance network',
    label: '💳 B2B Payments',
  },
  {
    niche: 'Autonomous drone fleet routing for middle-mile logistics in healthcare',
    skills: 'Ex-Amazon Air Lead, Robotics PhD from MIT, FAA certified drone pilot',
    label: '🚁 Logistics Drones',
  },
  {
    niche: 'Autonomous threat detection & automated SOC remediation for cloud-native SaaS',
    skills: 'Ex-CrowdStrike Director of Security Research, Kubernetes core contributor',
    label: '🔒 Cyber SOC AI',
  },
]

const API_URL = import.meta.env.VITE_API_URL as string

// ── Utility Functions ──────────────────────────────────────
const formatUSD = (n: number): string =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)

const formatMillions = (n: number): string =>
  n >= 1_000_000_000
    ? `$${(n / 1_000_000_000).toFixed(1)}B`
    : `$${(n / 1_000_000).toFixed(1)}M`

// ── Sub-Components ─────────────────────────────────────────

const VerdictBadge = ({ verdict }: { verdict: string }) => {
  const cls = {
    'STRONG BUY': 'verdict-strong-buy',
    'BUY':        'verdict-buy',
    'HOLD':       'verdict-hold',
    'PASS':       'verdict-pass',
  }[verdict] ?? 'verdict-hold'

  const icon = {
    'STRONG BUY': <Trophy className="w-4 h-4" />,
    'BUY':        <CheckCircle2 className="w-4 h-4" />,
    'HOLD':       <Clock className="w-4 h-4" />,
    'PASS':       <AlertCircle className="w-4 h-4" />,
  }[verdict] ?? null

  return (
    <span className={clsx('inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase', cls)}>
      {icon}{verdict}
    </span>
  )
}

const SkeletonCard = ({ lines = 3 }: { lines?: number }) => (
  <div className="glass-card p-5 space-y-3 animate-pulse">
    <div className="skeleton h-4 w-1/3 rounded" />
    {Array.from({ length: lines }).map((_, i) => (
      <div key={i} className={clsx('skeleton h-3 rounded', i % 2 === 0 ? 'w-full' : 'w-4/5')} />
    ))}
  </div>
)

const StatCard = ({
  icon, label, value, sub,
}: { icon: React.ReactNode; label: string; value: string; sub?: string }) => (
  <div className="glass-card p-4 flex items-start gap-3 transition-all duration-300 hover:border-brand-500/40 group">
    <div className="p-2 rounded-lg bg-brand-500/10 text-brand-400 group-hover:bg-brand-500/20 transition-colors">
      {icon}
    </div>
    <div className="min-w-0">
      <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">{label}</p>
      <p className="text-lg font-bold text-slate-100 mt-0.5 truncate">{value}</p>
      {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
    </div>
  </div>
)

const SectionTitle = ({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) => (
  <div className="flex items-center gap-2.5 mb-4">
    <div className="p-1.5 rounded-md bg-brand-500/15 text-brand-400">{icon}</div>
    <h2 className="text-base font-semibold text-slate-200">{children}</h2>
    <div className="flex-1 section-divider ml-2" />
  </div>
)

const CustomTooltip = ({ active, payload, label }: {
  active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string;
}) => {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-card px-3 py-2.5 shadow-xl text-xs space-y-1">
      <p className="text-slate-400 font-medium">{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color }} className="font-semibold">
          {p.name}: {formatMillions(p.value)}
        </p>
      ))}
    </div>
  )
}

// ── Export Bar Component ──────────────────────────────────
const ExportBar = ({ data }: { data: ApiResponse }) => {
  const [copied, setCopied] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  const handleCopyMarkdown = async () => {
    const r = data.report
    const md = `
# INVESTMENT THESIS: ${data.niche}
Date: ${new Date(data.created_at).toLocaleDateString()}
Verdict: ${r.investment_recommendation.verdict}

## Executive Summary
${r.executive_summary}

## Market Analysis
- TAM: $${r.market_analysis.tam_usd_billions}B
- CAGR: ${r.market_analysis.cagr_percent}%
- Key Drivers: ${r.market_analysis.key_drivers.join(', ')}

## Investment Recommendation
- Verdict: ${r.investment_recommendation.verdict}
- Check Size: $${r.investment_recommendation.suggested_check_size_usd.toLocaleString()}
- Ownership Target: ${r.investment_recommendation.target_ownership_percent}%
- Rationale: ${r.investment_recommendation.rationale}
`.trim()

    try {
      await navigator.clipboard.writeText(md)
      setExportError(null)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch (err) {
      console.error('Clipboard write failed', err)
      setExportError('Could not copy to clipboard — your browser blocked clipboard access.')
    }
  }

  const handleDownloadJSON = () => {
    let url: string | null = null
    try {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `vc-thesis-${data.id.slice(0, 8)}.json`
      a.click()
      setExportError(null)
    } catch (err) {
      console.error('JSON export failed', err)
      setExportError('Could not export the report as JSON.')
    } finally {
      if (url) URL.revokeObjectURL(url)
    }
  }

  return (
    <div className="no-print flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-900/80 border border-slate-800">
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <Layers className="w-4 h-4 text-brand-400" />
        <span>Export Actions</span>
        {exportError && (
          <span role="alert" className="flex items-center gap-1.5 text-red-400">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {exportError}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleCopyMarkdown}
          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
          <span>{copied ? 'Copied!' : 'Copy Markdown'}</span>
        </button>
        <button
          type="button"
          onClick={handleDownloadJSON}
          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors"
        >
          <Download className="w-3.5 h-3.5 text-slate-400" />
          <span>Export JSON</span>
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="px-3 py-1.5 rounded-lg bg-brand-500/20 hover:bg-brand-500/30 text-brand-300 text-xs font-semibold flex items-center gap-1.5 border border-brand-500/30 transition-colors"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print / PDF</span>
        </button>
      </div>
    </div>
  )
}

// ── Full Report Component ──────────────────────────────────
const ReportCanvas = ({ data }: { data: ApiResponse }) => {
  const { report, niche, created_at } = data
  const rec = report.investment_recommendation
  const fin = report.financial_projections
  const mkt = report.market_analysis

  return (
    <div className="animate-fade-in space-y-6 pb-12">
      <ExportBar data={data} />

      {data.persisted === false && (
        <div role="alert" className="flex items-start gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-300">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{data.warning ?? 'This report was not saved on the server.'}</span>
        </div>
      )}

      {/* ── Header ── */}
      <div className="glass-card p-6 glow-indigo">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-1 rounded-full bg-brand-500/15 text-brand-400 text-xs font-semibold uppercase tracking-wider">
                Investment Thesis
              </span>
              <span className="text-slate-600 text-xs">
                {new Date(created_at).toLocaleDateString('en-US', { dateStyle: 'medium' })}
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-100 leading-tight">
              {niche}
            </h1>
          </div>
          <VerdictBadge verdict={rec.verdict} />
        </div>
        <p className="mt-4 text-sm text-slate-400 leading-relaxed">
          {report.executive_summary}
        </p>
      </div>

      {/* ── KPI Grid ── */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <StatCard icon={<TrendingUp className="w-4 h-4" />} label="TAM"
          value={`$${mkt.tam_usd_billions}B`} sub={`${mkt.cagr_percent}% CAGR`} />
        <StatCard icon={<DollarSign className="w-4 h-4" />} label="Yr 1 ARR"
          value={formatMillions(fin.year_1_arr_usd)} sub="Target" />
        <StatCard icon={<Rocket className="w-4 h-4" />} label="Yr 3 ARR"
          value={formatMillions(fin.year_3_arr_usd)} sub="Projected" />
        <StatCard icon={<Activity className="w-4 h-4" />} label="Break-even"
          value={`${fin.break_even_months} mo`} sub="Timeline" />
      </div>

      {/* ── Charts ── */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Market Growth Chart */}
        <div className="glass-card p-5">
          <SectionTitle icon={<BarChart2 className="w-4 h-4" />}>Market Growth</SectionTitle>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={report.market_metrics_chart} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="tamGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#34d399" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="year" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={v => `$${(v / 1e9).toFixed(1)}B`} tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px', color: '#94a3b8', paddingTop: '8px' }} />
              <Area type="monotone" dataKey="tam" name="TAM" stroke="#6366f1" strokeWidth={2} fill="url(#tamGrad)" />
              <Area type="monotone" dataKey="projected_revenue" name="Revenue" stroke="#34d399" strokeWidth={2} fill="url(#revGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Unit Economics Bar Chart */}
        <div className="glass-card p-5">
          <SectionTitle icon={<Target className="w-4 h-4" />}>Unit Economics</SectionTitle>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart
              data={[{ name: 'LTV', value: fin.unit_economics.ltv_usd }, { name: 'CAC', value: fin.unit_economics.cac_usd }]}
              margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={v => `$${v.toLocaleString()}`} tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" name="USD" radius={[6, 6, 0, 0]} fill="url(#barGrad)" />
              <defs>
                <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#818cf8" />
                  <stop offset="100%" stopColor="#6366f1" />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-3 flex items-center justify-center gap-2">
            <span className="text-xs text-slate-500">LTV:CAC Ratio</span>
            <span className="text-sm font-bold text-accent-400">{fin.unit_economics.ltv_to_cac_ratio.toFixed(1)}x</span>
          </div>
        </div>
      </div>

      {/* ── Market Analysis ── */}
      <div className="glass-card p-5">
        <SectionTitle icon={<TrendingUp className="w-4 h-4" />}>Market Analysis</SectionTitle>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-2 font-medium">Key Growth Drivers</p>
            <ul className="space-y-2">
              {mkt.key_drivers.map((d, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-accent-400 shrink-0 mt-0.5" />
                  {d}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-2 font-medium">Risk Factors</p>
            <ul className="space-y-2">
              {mkt.risk_factors.map((r, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  {r}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* ── Competitive Landscape ── */}
      <div className="glass-card p-5">
        <SectionTitle icon={<Shield className="w-4 h-4" />}>Competitive Landscape</SectionTitle>
        <div className="mb-4 p-3.5 rounded-lg bg-accent-400/5 border border-accent-400/20">
          <p className="text-xs text-accent-400 font-semibold uppercase tracking-wider mb-1">White Space Opportunity</p>
          <p className="text-sm text-slate-300">{report.competitive_landscape.white_space_opportunity}</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {report.competitive_landscape.incumbents.map((inc, i) => (
            <div key={i} className="flex gap-3 p-3 rounded-lg bg-slate-800/50 border border-slate-700/40">
              <Building2 className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-200">{inc.name}</p>
                <p className="text-xs text-slate-400 mt-0.5">{inc.weakness}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Founder Edge ── */}
      <div className="glass-card p-5">
        <SectionTitle icon={<Star className="w-4 h-4" />}>Founder Edge</SectionTitle>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider mb-1">Skills Alignment</p>
              <p className="text-sm text-slate-300">{report.founder_edge.skills_alignment}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider mb-1">Moat Type</p>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-500/10 text-brand-300 text-xs font-semibold border border-brand-500/20">
                <Zap className="w-3 h-3" />
                {report.founder_edge.moat_type}
              </span>
            </div>
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wider mb-2">Unfair Advantages</p>
            <ul className="space-y-2">
              {report.founder_edge.unfair_advantages.map((a, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                  <ArrowRight className="w-3.5 h-3.5 text-brand-400 shrink-0 mt-0.5" />
                  {a}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* ── Go-to-Market ── */}
      <div className="glass-card p-5">
        <SectionTitle icon={<Rocket className="w-4 h-4" />}>Go-to-Market</SectionTitle>
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="p-3 rounded-lg bg-slate-800/50 border border-slate-700/40">
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1.5 font-medium">Primary Channel</p>
            <p className="text-sm text-slate-200 font-semibold">{report.go_to_market.primary_channel}</p>
          </div>
          <div className="p-3 rounded-lg bg-slate-800/50 border border-slate-700/40">
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1.5 font-medium">Target Segments</p>
            {report.go_to_market.customer_segments.map((s, i) => (
              <p key={i} className="text-xs text-slate-300 flex items-center gap-1.5 mt-1">
                <Users className="w-3 h-3 text-brand-400 shrink-0" />{s}
              </p>
            ))}
          </div>
          <div className="p-3 rounded-lg bg-slate-800/50 border border-slate-700/40">
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1.5 font-medium">Land & Expand</p>
            <p className="text-sm text-slate-300">{report.go_to_market.land_and_expand}</p>
          </div>
        </div>
      </div>

      {/* ── Investment Recommendation ── */}
      <div className="glass-card p-5 glow-emerald">
        <SectionTitle icon={<Lightbulb className="w-4 h-4" />}>Investment Recommendation</SectionTitle>
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <VerdictBadge verdict={rec.verdict} />
          <span className="text-xs text-slate-500">·</span>
          <span className="text-sm text-slate-300">
            Check: <span className="font-bold text-accent-400">{formatUSD(rec.suggested_check_size_usd)}</span>
          </span>
          <span className="text-xs text-slate-500">·</span>
          <span className="text-sm text-slate-300">
            Target ownership: <span className="font-bold text-accent-400">{rec.target_ownership_percent}%</span>
          </span>
        </div>
        <p className="text-sm text-slate-400 leading-relaxed">{rec.rationale}</p>
      </div>
    </div>
  )
}

// ── Empty State Component ──────────────────────────────────
const EmptyState = ({ onSelectPreset }: { onSelectPreset: (preset: typeof PRESETS[0]) => void }) => (
  <div className="flex flex-col items-center justify-center min-h-[65vh] text-center px-6 animate-fade-in">
    <div className="relative mb-6">
      <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-600/30 to-purple-600/30 border border-brand-500/20 flex items-center justify-center">
        <BarChart2 className="w-9 h-9 text-brand-400" />
      </div>
      <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-gradient-to-br from-brand-500 to-purple-500 flex items-center justify-center">
        <Sparkles className="w-2.5 h-2.5 text-white" />
      </div>
    </div>
    <h2 className="text-xl font-bold text-slate-200 mb-2">Ready to Analyze</h2>
    <p className="text-sm text-slate-500 max-w-sm leading-relaxed mb-6">
      Enter your target niche and founder skills in the sidebar, or select a sample preset below to start.
    </p>

    <div className="w-full max-w-lg">
      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Sample Startup Presets</p>
      <div className="grid grid-cols-2 gap-2.5">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => onSelectPreset(p)}
            className="p-3 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 hover:border-brand-500/40 text-left transition-all duration-200 group"
          >
            <p className="text-xs font-bold text-slate-200 group-hover:text-brand-300">{p.label}</p>
            <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">{p.niche}</p>
          </button>
        ))}
      </div>
    </div>
  </div>
)

// ── Loading State ──────────────────────────────────────────
const LoadingState = () => (
  <div className="space-y-6 animate-fade-in">
    <div className="glass-card p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-8 h-8 rounded-full bg-brand-500/20 flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-brand-400 animate-pulse" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-200">Analyzing with Gemini AI</p>
          <p className="text-xs text-slate-500">Evaluating market TAM, competitive moat & unit economics…</p>
        </div>
      </div>
      <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
        <div className="h-full bg-gradient-to-r from-brand-500 to-purple-500 rounded-full animate-shimmer" style={{ width: '70%' }} />
      </div>
    </div>
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
      {[...Array(4)].map((_, i) => <SkeletonCard key={i} lines={2} />)}
    </div>
    {[3, 2, 2].map((lines, i) => <SkeletonCard key={i} lines={lines} />)}
  </div>
)

// ── Saved Reports Tab ──────────────────────────────────────
const MyReportsTab = ({ reports, onLoadReport }: { reports: ApiResponse[]; onLoadReport: (r: ApiResponse) => void }) => (
  <div className="space-y-4 animate-fade-in">
    <div className="flex items-center justify-between">
      <h2 className="text-lg font-bold text-slate-100">Saved Investment Reports</h2>
      <span className="text-xs text-slate-500">{reports.length} report(s) saved</span>
    </div>

    {reports.length === 0 ? (
      <div className="glass-card p-12 text-center space-y-3">
        <FileText className="w-10 h-10 text-slate-600 mx-auto" />
        <p className="text-sm text-slate-400 font-medium">No saved reports yet</p>
        <p className="text-xs text-slate-600 max-w-xs mx-auto">
          Generate your first thesis on the Dashboard and it will automatically be saved here.
        </p>
      </div>
    ) : (
      <div className="grid gap-3">
        {reports.map((r) => (
          <div
            key={r.id}
            onClick={() => onLoadReport(r)}
            className="glass-card p-4 flex items-center justify-between hover:border-brand-500/40 cursor-pointer transition-all group"
          >
            <div className="space-y-1 min-w-0 pr-4">
              <div className="flex items-center gap-2">
                <VerdictBadge verdict={r.report.investment_recommendation.verdict} />
                <span className="text-xs text-slate-500">
                  {new Date(r.created_at).toLocaleDateString()}
                </span>
              </div>
              <p className="text-sm font-semibold text-slate-200 truncate group-hover:text-brand-300">
                {r.niche}
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-brand-400 shrink-0" />
          </div>
        ))}
      </div>
    )}
  </div>
)

// ── Settings Tab ───────────────────────────────────────────
const SettingsTab = ({
  mockMode, onToggleMock, apiUrl,
}: { mockMode: boolean; onToggleMock: (v: boolean) => void; apiUrl: string }) => {
  const [healthStatus, setHealthStatus] = useState<'checking' | 'ok' | 'error'>('checking')
  const [healthDetail, setHealthDetail] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const target = `${apiUrl || 'http://localhost:8000'}/health`

    fetch(target, { signal: controller.signal })
      .then(async res => {
        if (res.ok) {
          setHealthStatus('ok')
          setHealthDetail(null)
          return
        }
        const body = await res.json().catch(() => null) as { status?: string; db_reachable?: boolean } | null
        setHealthStatus('error')
        setHealthDetail(
          body?.db_reachable === false
            ? `Backend reachable but its database is unavailable (HTTP ${res.status}).`
            : `Backend responded with HTTP ${res.status}.`
        )
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.name === 'AbortError') return
        console.error(`Health check against ${target} failed`, err)
        setHealthStatus('error')
        setHealthDetail(err instanceof Error ? err.message : 'Backend unreachable.')
      })

    return () => controller.abort()
  }, [apiUrl])

  return (
    <div className="space-y-6 max-w-2xl animate-fade-in">
      <h2 className="text-lg font-bold text-slate-100">Application Settings</h2>

      {/* Backend API status */}
      <div className="glass-card p-5 space-y-3">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Backend API Connection</h3>
        <div className="flex items-center justify-between p-3 rounded-lg bg-slate-800/60 border border-slate-700/50">
          <div>
            <p className="text-xs text-slate-400">Endpoint URL</p>
            <p className="text-sm font-mono text-slate-200 mt-0.5">{apiUrl || 'http://localhost:8000'}</p>
          </div>
          <span className={clsx('px-2.5 py-1 rounded-full text-xs font-bold uppercase', {
            'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30': healthStatus === 'ok',
            'bg-rose-500/20 text-rose-400 border border-rose-500/30': healthStatus === 'error',
            'bg-slate-700 text-slate-300': healthStatus === 'checking',
          })}>
            {healthStatus === 'ok' ? 'Connected' : healthStatus === 'error' ? 'Offline / Mock' : 'Checking…'}
          </span>
        </div>
        {healthDetail && (
          <p role="alert" className="text-xs text-rose-400">{healthDetail}</p>
        )}
      </div>

      {/* Mock Mode Toggle */}
      <div className="glass-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-200">Demo / Instant Mock Mode</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Generates realistic instant reports without consuming Gemini API quota.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onToggleMock(!mockMode)}
            className={clsx('w-12 h-6 rounded-full transition-colors relative p-0.5', mockMode ? 'bg-brand-500' : 'bg-slate-700')}
          >
            <div className={clsx('w-5 h-5 rounded-full bg-white transition-transform', mockMode ? 'translate-x-6' : 'translate-x-0')} />
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Help Tab ───────────────────────────────────────────────
const HelpTab = () => (
  <div className="space-y-6 max-w-3xl animate-fade-in">
    <div>
      <h2 className="text-lg font-bold text-slate-100">Help & User Guide</h2>
      <p className="text-sm text-slate-400 mt-1">
        Learn how VC-PROSPECT 2026 generates institutional-grade investment thesis memos.
      </p>
    </div>

    <div className="space-y-4">
      <div className="glass-card p-5 space-y-2">
        <h3 className="text-sm font-semibold text-brand-300">How does VC-PROSPECT work?</h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          The app uses Google's Gemini Flash model to evaluate a startup's niche and founder skills against top-tier venture capital criteria. It calculates market size (TAM), competitive moats, CAC/LTV unit economics, and provides an actionable investment verdict.
        </p>
      </div>

      <div className="glass-card p-5 space-y-2">
        <h3 className="text-sm font-semibold text-brand-300">Keyboard Shortcuts</h3>
        <p className="text-xs text-slate-400">
          Press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[11px]">Cmd + Enter</kbd> or <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[11px]">Ctrl + Enter</kbd> anywhere in the input textareas to instantly generate a thesis.
        </p>
      </div>

      <div className="glass-card p-5 space-y-2">
        <h3 className="text-sm font-semibold text-brand-300">Exporting to PDF</h3>
        <p className="text-xs text-slate-400">
          Click the <strong className="text-slate-200">Print / PDF</strong> button on any active report to trigger your browser's print dialog. The print CSS automatically cleans up the navigation sidebar for a clean executive memo.
        </p>
      </div>
    </div>
  </div>
)

// ── Sidebar Component ──────────────────────────────────────
interface SidebarProps {
  activeTab: TabType
  onSelectTab: (t: TabType) => void
  niche: string
  skills: string
  loading: boolean
  error: string | null
  mockMode: boolean
  onNicheChange: (v: string) => void
  onSkillsChange: (v: string) => void
  onSubmit: () => void
}

const Sidebar = ({
  activeTab, onSelectTab, niche, skills, loading, error, mockMode,
  onNicheChange, onSkillsChange, onSubmit,
}: SidebarProps) => {
  const navItems: { icon: React.ReactNode; label: string; tab: TabType }[] = [
    { icon: <LayoutDashboard className="w-4 h-4" />, label: 'Dashboard',  tab: 'dashboard' },
    { icon: <FileText className="w-4 h-4" />,        label: 'My Reports', tab: 'my-reports' },
    { icon: <Settings className="w-4 h-4" />,        label: 'Settings',   tab: 'settings' },
    { icon: <HelpCircle className="w-4 h-4" />,      label: 'Help',       tab: 'help' },
  ]

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      if (niche.trim() && skills.trim() && !loading) {
        onSubmit()
      }
    }
  }

  return (
    <aside
      id="sidebar"
      aria-label="Application sidebar"
      className="fixed top-0 left-0 h-full flex flex-col bg-slate-950 border-r border-slate-800/80"
      style={{ width: 'var(--sidebar-width)' }}
    >
      {/* Logo */}
      <div className="h-[var(--header-height)] flex items-center px-5 border-b border-slate-800/80 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-purple-600 flex items-center justify-center shadow-lg shadow-brand-900/40">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-100 leading-none">VC-PROSPECT</p>
            <p className="text-[10px] text-brand-400 font-semibold tracking-widest">2026</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="px-3 py-4 space-y-1 border-b border-slate-800/50 shrink-0" aria-label="Main navigation">
        {navItems.map(item => (
          <div
            key={item.tab}
            role="button"
            tabIndex={0}
            onClick={() => onSelectTab(item.tab)}
            className={activeTab === item.tab ? 'nav-item-active' : 'nav-item'}
            aria-current={activeTab === item.tab ? 'page' : undefined}
          >
            {item.icon}
            <span>{item.label}</span>
            {activeTab === item.tab && <ChevronRight className="w-3.5 h-3.5 ml-auto text-brand-400" />}
          </div>
        ))}
      </nav>

      {/* Form (only on Dashboard tab) */}
      {activeTab === 'dashboard' && (
        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-5">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Generate Thesis
              </h3>
              {mockMode && (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  DEMO MOCK MODE
                </span>
              )}
            </div>

            {/* Niche Field */}
            <div className="space-y-1.5 mb-4">
              <label htmlFor="niche-input" className="text-xs font-medium text-slate-400">
                Target Niche
              </label>
              <textarea
                id="niche-input"
                className="input-field h-20"
                placeholder="e.g. AI-powered legal document automation for SMBs in Latin America"
                value={niche}
                onChange={e => onNicheChange(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading}
                maxLength={500}
                aria-describedby="niche-hint"
              />
              <p id="niche-hint" className="text-[10px] text-slate-600">
                {niche.length}/500 characters
              </p>
            </div>

            {/* Skills Field */}
            <div className="space-y-1.5 mb-5">
              <label htmlFor="skills-input" className="text-xs font-medium text-slate-400">
                Founder Skills
              </label>
              <textarea
                id="skills-input"
                className="input-field h-24"
                placeholder="e.g. 10yr BigLaw attorney, ex-Stripe PM, NLP engineer, Spanish fluent"
                value={skills}
                onChange={e => onSkillsChange(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading}
                maxLength={500}
                aria-describedby="skills-hint"
              />
              <p id="skills-hint" className="text-[10px] text-slate-600">
                {skills.length}/500 characters
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div role="alert" className="flex items-start gap-2 p-3 mb-4 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-400">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              id="generate-btn"
              type="button"
              className="btn-primary"
              onClick={onSubmit}
              disabled={loading || !niche.trim() || !skills.trim()}
              aria-busy={loading}
              aria-label={loading ? 'Generating investment thesis…' : 'Generate investment thesis'}
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-white/20 border-t-white animate-spin" />
                  <span>Analyzing…</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate Thesis</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="px-4 py-3 border-t border-slate-800/50 shrink-0">
        <p className="text-[10px] text-slate-700 text-center">
          VC-PROSPECT 2026 · Powered by Gemini AI
        </p>
      </div>
    </aside>
  )
}

// ── Main Application Component ─────────────────────────────
export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('dashboard')
  const [niche, setNiche]         = useState('')
  const [skills, setSkills]       = useState('')
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState<string | null>(null)
  const [result, setResult]       = useState<ApiResponse | null>(null)
  const [mockMode, setMockMode]   = useState(false)

  // Local storage for saved reports history
  const [savedReports, setSavedReports] = useState<ApiResponse[]>(() => {
    try {
      const saved = localStorage.getItem('vc_saved_reports')
      if (!saved) return []
      const parsed: unknown = JSON.parse(saved)
      if (!Array.isArray(parsed)) {
        console.warn('Discarding saved reports: stored value is not an array')
        return []
      }
      const valid = parsed.filter(isApiResponse)
      if (valid.length !== parsed.length) {
        console.warn(`Discarded ${parsed.length - valid.length} malformed saved report(s) from localStorage`)
      }
      return valid
    } catch (err) {
      console.error('Could not read saved reports from localStorage', err)
      return []
    }
  })

  const canvasRef = useRef<HTMLDivElement>(null)

  const [storageWarning, setStorageWarning] = useState<string | null>(null)

  // Save reports to localStorage whenever updated
  useEffect(() => {
    try {
      localStorage.setItem('vc_saved_reports', JSON.stringify(savedReports))
      setStorageWarning(null)
    } catch (err) {
      console.error('Could not persist saved reports to localStorage', err)
      setStorageWarning(
        'Report history could not be saved in this browser (storage full or unavailable). '
        + 'Reports will be lost when you reload.'
      )
    }
  }, [savedReports])

  // Select a sample preset
  const handleSelectPreset = (preset: typeof PRESETS[0]) => {
    setNiche(preset.niche)
    setSkills(preset.skills)
    setActiveTab('dashboard')
  }

  // Generate Investment Thesis
  const handleGenerate = useCallback(async () => {
    if (!niche.trim() || !skills.trim()) return

    setLoading(true)
    setError(null)

    try {
      const response = await fetch(`${API_URL || 'http://localhost:8000'}/api/generate-thesis`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ niche: niche.trim(), skills: skills.trim(), mock: mockMode }),
        signal: AbortSignal.timeout(90_000),
      })

      if (response.status === 429) {
        throw new Error('Rate limit reached. Please wait a moment and try again.')
      }
      if (!response.ok) {
        const body = await response.json().catch((err: unknown) => {
          console.error(`Could not parse error body for HTTP ${response.status}`, err)
          return {}
        })
        const detail = (body as { detail?: unknown }).detail
        throw new Error(
          typeof detail === 'string'
            ? detail
            : `Server error (${response.status} ${response.statusText || 'error'})`
        )
      }

      let payload: unknown
      try {
        payload = await response.json()
      } catch (err) {
        console.error('Could not parse the thesis response body', err)
        throw new Error('The server returned a response that could not be read. Please retry.')
      }

      if (!isApiResponse(payload)) {
        console.error('Thesis response failed validation', payload)
        throw new Error('The server returned an incomplete report. Please try again.')
      }

      const data = payload
      setResult(data)

      // Add to saved reports history (avoiding duplicate IDs)
      setSavedReports(prev => [data, ...prev.filter(r => r.id !== data.id)])

      // Scroll canvas to top
      canvasRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err: unknown) {
      console.error('Thesis generation failed', err)
      if (err instanceof Error) {
        if (err.name === 'TimeoutError') {
          setError('Request timed out. The AI is taking longer than expected — please retry.')
        } else if (err.name === 'TypeError') {
          setError(`Could not reach the backend at ${API_URL || 'http://localhost:8000'}. Check that it is running.`)
        } else {
          setError(err.message)
        }
      } else {
        setError('An unexpected error occurred. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }, [niche, skills, mockMode])

  return (
    <div className="flex h-screen overflow-hidden bg-slate-950">
      {/* Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        niche={niche}
        skills={skills}
        loading={loading}
        error={error}
        mockMode={mockMode}
        onNicheChange={setNiche}
        onSkillsChange={setSkills}
        onSubmit={handleGenerate}
      />

      {/* Main Canvas */}
      <main
        ref={canvasRef}
        id="main-canvas"
        role="main"
        aria-label="Investment thesis report canvas"
        className="flex-1 overflow-y-auto"
        style={{ marginLeft: 'var(--sidebar-width)' }}
      >
        {/* Header */}
        <header
          className="sticky top-0 z-10 h-[var(--header-height)] flex items-center justify-between px-6 bg-slate-950/90 backdrop-blur-sm border-b border-slate-800/60"
          aria-label="Page header"
        >
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <LayoutDashboard className="w-4 h-4" />
            <span className="capitalize">{activeTab.replace('-', ' ')}</span>
            {activeTab === 'dashboard' && result && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
                <span className="text-slate-300 font-medium truncate max-w-xs">{result.niche}</span>
              </>
            )}
          </div>
          {result && activeTab === 'dashboard' && (
            <div className="flex items-center gap-1.5 text-xs text-accent-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Report generated
            </div>
          )}
        </header>

        {/* Dynamic Tab Content */}
        <div className="px-6 py-6 max-w-5xl mx-auto">
          {activeTab === 'dashboard' && (
            <>
              {loading  && <LoadingState />}
              {!loading && result  && <ReportCanvas data={result} />}
              {!loading && !result && <EmptyState onSelectPreset={handleSelectPreset} />}
            </>
          )}

          {storageWarning && (
            <div role="alert" className="flex items-start gap-2 p-3 mb-4 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-300">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{storageWarning}</span>
            </div>
          )}

          {activeTab === 'my-reports' && (
            <MyReportsTab
              reports={savedReports}
              onLoadReport={(report) => {
                setResult(report)
                setNiche(report.niche)
                setSkills(report.skills)
                setActiveTab('dashboard')
              }}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsTab
              mockMode={mockMode}
              onToggleMock={setMockMode}
              apiUrl={API_URL}
            />
          )}

          {activeTab === 'help' && <HelpTab />}
        </div>
      </main>
    </div>
  )
}
