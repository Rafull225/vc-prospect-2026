import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import App from '../App'

describe('App — Unit Tests', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
    localStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('renders without crashing', () => {
    render(<App />)
    expect(document.body).toBeTruthy()
  })

  it('shows the Generate Thesis button on Dashboard tab', () => {
    render(<App />)
    const btn = screen.getByRole('button', { name: /generate investment thesis/i })
    expect(btn).toBeInTheDocument()
  })

  it('button is disabled when inputs are empty', () => {
    render(<App />)
    const btn = screen.getByRole('button', { name: /generate investment thesis/i })
    expect(btn).toBeDisabled()
  })

  it('switches tabs to My Reports, Settings, and Help', () => {
    render(<App />)
    
    // Click Settings tab
    const settingsBtn = screen.getByText('Settings')
    fireEvent.click(settingsBtn)
    expect(screen.getByText('Application Settings')).toBeInTheDocument()

    // Click Help tab
    const helpBtn = screen.getByText('Help')
    fireEvent.click(helpBtn)
    expect(screen.getByText('Help & User Guide')).toBeInTheDocument()

    // Click My Reports tab
    const reportsBtn = screen.getByText('My Reports')
    fireEvent.click(reportsBtn)
    expect(screen.getByText('Saved Investment Reports')).toBeInTheDocument()
  })

  it('populates fields when a sample preset chip is clicked', () => {
    render(<App />)
    
    // Click a preset sample button
    const presetBtn = screen.getByText('🤖 AI Legal LatAm')
    fireEvent.click(presetBtn)

    const nicheInput = screen.getByLabelText('Target Niche') as HTMLTextAreaElement
    expect(nicheInput.value).toContain('AI-powered legal document automation')
  })

  it('handles mock mode report generation cleanly', async () => {
    render(<App />)

    // Fill in inputs using presets
    const presetBtn = screen.getByText('🤖 AI Legal LatAm')
    fireEvent.click(presetBtn)

    // Mock fetch response for thesis generation
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: 'test-uuid-999',
          niche: 'AI Legal Automation',
          skills: 'BigLaw Attorney',
          created_at: new Date().toISOString(),
          report: {
            executive_summary: 'Test summary for legal automation.',
            market_analysis: { tam_usd_billions: 50, cagr_percent: 20, key_drivers: ['Driver 1'], risk_factors: ['Risk 1'] },
            competitive_landscape: { incumbents: [{ name: 'Incumbent', weakness: 'Slow' }], white_space_opportunity: 'White space' },
            founder_edge: { skills_alignment: 'Aligned', moat_type: 'Data Moat', unfair_advantages: ['Advantage'] },
            go_to_market: { primary_channel: 'PLG', customer_segments: ['Law firms'], land_and_expand: 'Expand' },
            financial_projections: { year_1_arr_usd: 100000, year_3_arr_usd: 1000000, break_even_months: 12, unit_economics: { ltv_usd: 5000, cac_usd: 1000, ltv_to_cac_ratio: 5 } },
            investment_recommendation: { verdict: 'STRONG BUY', rationale: 'Great opportunity', suggested_check_size_usd: 500000, target_ownership_percent: 10 },
            market_metrics_chart: [{ year: '2024', tam: 50000000000, projected_revenue: 100000 }],
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    )

    const generateBtn = screen.getByRole('button', { name: /generate investment thesis/i })
    fireEvent.click(generateBtn)

    await waitFor(() => {
      expect(screen.getByText('Test summary for legal automation.')).toBeInTheDocument()
    })
  })

  it('surfaces an error when the server returns an incomplete report', async () => {
    render(<App />)
    fireEvent.click(screen.getByText('🤖 AI Legal LatAm'))

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: 'partial-1',
          niche: 'AI Legal',
          skills: 'Attorney',
          created_at: new Date().toISOString(),
          report: { executive_summary: 'Only a summary' },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    )

    fireEvent.click(screen.getByRole('button', { name: /generate investment thesis/i }))

    await waitFor(() => {
      expect(screen.getByText(/incomplete report/i)).toBeInTheDocument()
    })
  })

  it('surfaces the server detail message on an error response', async () => {
    render(<App />)
    fireEvent.click(screen.getByText('🤖 AI Legal LatAm'))

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ detail: 'Gemini API quota exceeded.' }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      })
    )

    fireEvent.click(screen.getByRole('button', { name: /generate investment thesis/i }))

    await waitFor(() => {
      expect(screen.getByText('Gemini API quota exceeded.')).toBeInTheDocument()
    })
  })

  it('discards malformed saved reports instead of crashing', () => {
    localStorage.setItem('vc_saved_reports', JSON.stringify([{ id: 'broken', report: {} }]))

    render(<App />)
    fireEvent.click(screen.getByText('My Reports'))

    expect(screen.getByText('No saved reports yet')).toBeInTheDocument()
  })
})
