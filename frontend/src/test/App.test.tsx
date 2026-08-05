import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import App from '../App'

describe('App — Unit Tests', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  // ── Rendering ──────────────────────────────────────────
  it('renders without crashing', () => {
    render(<App />)
    expect(document.body).toBeTruthy()
  })

  it('shows the Generate Thesis button', () => {
    render(<App />)
    // aria-label is "Generate investment thesis" when not loading
    const btn = screen.getByRole('button', { name: /generate investment thesis/i })
    expect(btn).toBeInTheDocument()
  })

  it('button is disabled when both fields are empty', () => {
    render(<App />)
    const btn = screen.getByRole('button', { name: /generate investment thesis/i })
    expect(btn).toBeDisabled()
  })

  it('shows niche and skills textareas in the sidebar', () => {
    render(<App />)
    const nicheInput  = screen.getByLabelText('Target Niche')
    const skillsInput = screen.getByLabelText('Founder Skills')
    expect(nicheInput).toBeInTheDocument()
    expect(skillsInput).toBeInTheDocument()
  })

  it('button becomes enabled when both fields have text', async () => {
    const { getByLabelText, getByRole } = render(<App />)
    const { userEvent } = await import('@testing-library/user-event')
    const user = userEvent.setup()

    await user.type(getByLabelText('Target Niche'), 'AI SaaS')
    await user.type(getByLabelText('Founder Skills'), 'Python, ML')

    const btn = getByRole('button', { name: /generate investment thesis/i })
    expect(btn).toBeEnabled()
  })

  // ── API URL Validation ─────────────────────────────────
  it('still renders when VITE_API_URL is empty', () => {
    vi.stubEnv('VITE_API_URL', '')
    render(<App />)
    expect(document.body).toBeTruthy()
  })
})
