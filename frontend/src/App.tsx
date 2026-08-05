/**
 * VC-PROSPECT 2026 — Main Application
 * React + Vite + Tailwind CSS + Recharts + Lucide
 * Production-ready for Vercel deployment
 */

import { useState, useCallback, useRef } from 'react'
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
  Settings, HelpCircle, Rocket, Star,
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
}

// ── Environment Variable — NO localhost hardcoded ──────────
const API_URL = import.meta.env.VITE_API_URL as string

// ── Utility ────────────────────────────────────────────────
const formatUSD = (n: number): string =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)

const formatMillions = (n: number): string =>
  n >= 1_000_000_000
    ? `$${(n / 1_000_000_000).toFixed(1)}B`
    : `$${(n / 1_000_000).toFixed(1)}M`

// ── Sub-Components ─────────────────────────────────────────

/** Verdict badge with dynamic styling */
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

/** Loading skeleton card */
const SkeletonCard = ({ lines = 3 }: { lines?: number }) => (
  <div className="glass-card p-5 space-y-3 animate-pulse">
    <div className="skeleton h-4 w-1/3 rounded" />
    {Array.from({ length: lines }).map((_, i) => (
      <div key={i} className={clsx('skeleton h-3 rounded', i % 2 === 0 ? 'w-full' : 'w-4/5')} />
    ))}
  </div>
)

/** KPI stat card */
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

/** Section heading */
const SectionTitle = ({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) => (
  <div className="flex items-center gap-2.5 mb-4">
    <div className="p-1.5 rounded-md bg-brand-500/15 text-brand-400">{icon}</div>
    <h2 className="text-base font-semibold text-slate-200">{children}</h2>
    <div className="flex-1 section-divider ml-2" />
  </div>
)

/** Custom Recharts Tooltip */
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

// ── Full Report Component ──────────────────────────────────
const ReportCanvas = ({ data }: { data: ApiResponse }) => {
  const { report, niche, created_at } = data
  const rec = report.investment_recommendation
  const fin = report.financial_projections
  const mkt = report.market_analysis

  return (
    <div className="animate-fade-in space-y-6 pb-12">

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
              <Bar dataKey="value" name="USD" radius={[6, 6, 0, 0]}
                fill="url(#barGrad)"
              />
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
                  <AlertCircle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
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

// ── Empty State ────────────────────────────────────────────
const EmptyState = () => (
  <div className="flex flex-col items-center justify-center h-full min-h-[60vh] text-center px-8 animate-fade-in">
    <div className="relative mb-6">
      <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-600/30 to-purple-600/30 border border-brand-500/20 flex items-center justify-center">
        <BarChart2 className="w-9 h-9 text-brand-400" />
      </div>
      <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-gradient-to-br from-brand-500 to-purple-500 flex items-center justify-center">
        <Sparkles className="w-2.5 h-2.5 text-white" />
      </div>
    </div>
    <h2 className="text-xl font-bold text-slate-200 mb-2">Ready to Analyze</h2>
    <p className="text-sm text-slate-500 max-w-xs leading-relaxed">
      Enter your target niche and founder skills in the sidebar to generate a full AI-powered investment thesis.
    </p>
    <div className="mt-6 grid grid-cols-3 gap-3 w-full max-w-sm">
      {['Market Analysis', 'Competitive Moat', 'Financial Model'].map(item => (
        <div key={item} className="glass-card p-3 text-center">
          <p className="text-xs text-slate-500 font-medium">{item}</p>
        </div>
      ))}
    </div>
  </div>
)

// ── Loading State ──────────────────────────────────────────
const LoadingState = () => (
  <div className="space-y-6 animate-fade-in">
    <div className="glass-card p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-8 h-8 rounded-full bg-brand-500/20 flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-brand-400 animate-pulse-slow" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-200">Analyzing with Gemini AI</p>
          <p className="text-xs text-slate-500">Generating investment thesis…</p>
        </div>
      </div>
      <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
        <div className="h-full bg-gradient-to-r from-brand-500 to-purple-500 rounded-full animate-shimmer"
          style={{ backgroundSize: '400px 100%', width: '60%' }} />
      </div>
    </div>
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
      {[...Array(4)].map((_, i) => <SkeletonCard key={i} lines={2} />)}
    </div>
    {[3, 2, 2].map((lines, i) => <SkeletonCard key={i} lines={lines} />)}
  </div>
)

// ── Sidebar ────────────────────────────────────────────────

interface SidebarProps {
  niche: string
  skills: string
  loading: boolean
  error: string | null
  onNicheChange: (v: string) => void
  onSkillsChange: (v: string) => void
  onSubmit: () => void
}

const Sidebar = ({ niche, skills, loading, error, onNicheChange, onSkillsChange, onSubmit }: SidebarProps) => {
  const navItems = [
    { icon: <LayoutDashboard className="w-4 h-4" />, label: 'Dashboard', active: true },
    { icon: <FileText className="w-4 h-4" />,        label: 'My Reports',  active: false },
    { icon: <Settings className="w-4 h-4" />,        label: 'Settings',    active: false },
    { icon: <HelpCircle className="w-4 h-4" />,      label: 'Help',        active: false },
  ]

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
          <div key={item.label} role="button" tabIndex={0}
            className={item.active ? 'nav-item-active' : 'nav-item'}
            aria-current={item.active ? 'page' : undefined}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.active && <ChevronRight className="w-3.5 h-3.5 ml-auto text-brand-400" />}
          </div>
        ))}
      </nav>

      {/* Form */}
      <div className="flex-1 overflow-y-auto px-4 py-5 space-y-5">
        <div>
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Generate Thesis
          </h3>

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
              disabled={loading}
              maxLength={500}
              aria-describedby="skills-hint"
            />
            <p id="skills-hint" className="text-[10px] text-slate-600">
              {skills.length}/500 characters
            </p>
          </div>

          {/* Error */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3 mb-4 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-400"
            >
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

        {/* Info Card */}
        <div className="glass-card p-3.5 space-y-2">
          <p className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-brand-400" />
            Powered by Gemini Pro
          </p>
          <p className="text-[11px] text-slate-600 leading-relaxed">
            Analysis covers TAM, competitive moat, unit economics, GTM strategy and investment recommendation.
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-slate-800/50 shrink-0">
        <p className="text-[10px] text-slate-700 text-center">
          VC-PROSPECT 2026 · Built with Gemini AI
        </p>
      </div>
    </aside>
  )
}

// ── Main App ───────────────────────────────────────────────
export default function App() {
  const [niche, setNiche]     = useState('')
  const [skills, setSkills]   = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState<string | null>(null)
  const [result, setResult]   = useState<ApiResponse | null>(null)

  const canvasRef = useRef<HTMLDivElement>(null)

  const handleGenerate = useCallback(async () => {
    if (!niche.trim() || !skills.trim()) return
    if (!API_URL) {
      setError('API URL not configured. Check VITE_API_URL environment variable.')
      return
    }

    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const response = await fetch(`${API_URL}/api/generate-thesis`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ niche: niche.trim(), skills: skills.trim() }),
        signal: AbortSignal.timeout(90_000), // 90s timeout — Gemini can be slow
      })

      if (response.status === 429) {
        throw new Error('Rate limit reached. Please wait a moment and try again.')
      }
      if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        throw new Error((body as { detail?: string }).detail ?? `Server error (${response.status})`)
      }

      const data = await response.json() as ApiResponse
      setResult(data)

      // Scroll canvas to top on new result
      canvasRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.name === 'TimeoutError'
          ? 'Request timed out. The AI is taking longer than expected — please retry.'
          : err.message
        )
      } else {
        setError('An unexpected error occurred. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }, [niche, skills])

  return (
    <div className="flex h-screen overflow-hidden bg-slate-950">
      {/* ── Fixed Sidebar ── */}
      <Sidebar
        niche={niche}
        skills={skills}
        loading={loading}
        error={error}
        onNicheChange={setNiche}
        onSkillsChange={setSkills}
        onSubmit={handleGenerate}
      />

      {/* ── Main Canvas ── */}
      <main
        ref={canvasRef}
        id="main-canvas"
        role="main"
        aria-label="Investment thesis report canvas"
        className="flex-1 overflow-y-auto"
        style={{ marginLeft: 'var(--sidebar-width)' }}
      >
        {/* Top bar */}
        <header
          className="sticky top-0 z-10 h-[var(--header-height)] flex items-center justify-between px-6 bg-slate-950/90 backdrop-blur-sm border-b border-slate-800/60"
          aria-label="Page header"
        >
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <LayoutDashboard className="w-4 h-4" />
            <span>Dashboard</span>
            {result && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
                <span className="text-slate-300 font-medium truncate max-w-xs">{result.niche}</span>
              </>
            )}
          </div>
          {result && (
            <div className="flex items-center gap-1.5 text-xs text-accent-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Report generated
            </div>
          )}
        </header>

        {/* Content area */}
        <div className="px-6 py-6 max-w-5xl mx-auto">
          {loading  && <LoadingState />}
          {!loading && result  && <ReportCanvas data={result} />}
          {!loading && !result && <EmptyState />}
        </div>
      </main>
    </div>
  )
}
