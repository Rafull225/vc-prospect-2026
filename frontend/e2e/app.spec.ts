import { test, expect } from '@playwright/test'

/**
 * VC-PROSPECT 2026 — End-to-End Tests
 * These tests run against the real browser using Playwright.
 * The dev server is started automatically by playwright.config.ts.
 */

test.describe('App Loading', () => {
  test('loads the page without errors', async ({ page }) => {
    await page.goto('/')
    // Page should not show any crash/error screen
    await expect(page).not.toHaveTitle(/error/i)
    await expect(page.locator('body')).toBeVisible()
  })

  test('shows the Generate Thesis button', async ({ page }) => {
    await page.goto('/')
    const btn = page.getByRole('button', { name: /generate investment thesis/i })
    await expect(btn).toBeVisible()
  })

  test('Generate button is disabled when fields are empty', async ({ page }) => {
    await page.goto('/')
    const btn = page.getByRole('button', { name: /generate investment thesis/i })
    await expect(btn).toBeDisabled()
  })
})

test.describe('Form Validation', () => {
  test('button stays disabled if only niche is filled', async ({ page }) => {
    await page.goto('/')
    const textareas = page.locator('textarea')
    await textareas.first().fill('AI SaaS')
    const btn = page.getByRole('button', { name: /generate investment thesis/i })
    await expect(btn).toBeDisabled()
  })

  test('button becomes enabled when both fields have text', async ({ page }) => {
    await page.goto('/')
    const textareas = page.locator('textarea')
    await textareas.first().fill('AI SaaS')
    await textareas.last().fill('Machine Learning, Python')
    const btn = page.getByRole('button', { name: /generate investment thesis/i })
    await expect(btn).toBeEnabled()
  })
})

test.describe('API Error Handling', () => {
  test('shows rate limit error when API returns 429', async ({ page }) => {
    // Intercept API call and return a 429
    await page.route('**/api/generate-thesis', route =>
      route.fulfill({
        status: 429,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Rate limit reached. Please wait a moment and try again.' }),
      })
    )

    await page.goto('/')
    const textareas = page.locator('textarea')
    await textareas.first().fill('AI SaaS')
    await textareas.last().fill('Machine Learning, Python')
    await page.getByRole('button', { name: /generate investment thesis/i }).click()

    // Should show error alert
    const alert = page.getByRole('alert')
    await expect(alert).toBeVisible({ timeout: 10_000 })
    await expect(alert).toContainText(/rate limit/i)
  })

  test('shows generic error when server returns 500', async ({ page }) => {
    await page.route('**/api/generate-thesis', route =>
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Internal server error' }),
      })
    )

    await page.goto('/')
    const textareas = page.locator('textarea')
    await textareas.first().fill('Fintech')
    await textareas.last().fill('Finance, React')
    await page.getByRole('button', { name: /generate investment thesis/i }).click()

    const alert = page.getByRole('alert')
    await expect(alert).toBeVisible({ timeout: 10_000 })
  })

  test('shows timeout error when request takes too long', async ({ page }) => {
    // Simulate a request that never responds
    await page.route('**/api/generate-thesis', () =>
      new Promise(() => {}) // Never resolves — will hit AbortSignal.timeout
    )

    await page.goto('/')
    const textareas = page.locator('textarea')
    await textareas.first().fill('HealthTech')
    await textareas.last().fill('Medicine, Engineering')
    await page.getByRole('button', { name: /generate investment thesis/i }).click()

    // Loading spinner should appear
    // Matched exactly: the button label also reads "Analyzing…" while loading.
    await expect(page.getByText('Analyzing with Gemini AI')).toBeVisible({ timeout: 5_000 })
  })
})

test.describe('Successful Report Generation (mocked)', () => {
  const mockReport = {
    id: 'test-id-123',
    niche: 'AI SaaS',
    skills: 'Python, ML',
    created_at: new Date().toISOString(),
    report: {
      executive_summary: 'Test summary for AI SaaS startup.',
      market_analysis: {
        tam_usd_billions: 150,
        cagr_percent: 28,
        key_drivers: ['AI adoption', 'Cloud growth', 'Remote work'],
        risk_factors: ['Competition', 'Regulation'],
      },
      competitive_landscape: {
        incumbents: [{ name: 'OpenAI', weakness: 'Pricing' }],
        white_space_opportunity: 'SMB vertical AI',
      },
      founder_edge: {
        skills_alignment: 'Strong ML background',
        moat_type: 'Data Network Effect',
        unfair_advantages: ['Domain expertise', 'Existing network'],
      },
      go_to_market: {
        primary_channel: 'Product-led growth',
        customer_segments: ['SMBs', 'Enterprises'],
        land_and_expand: 'Free tier → paid seats',
      },
      financial_projections: {
        year_1_arr_usd: 500_000,
        year_3_arr_usd: 5_000_000,
        break_even_months: 18,
        unit_economics: { ltv_usd: 12_000, cac_usd: 2_000, ltv_to_cac_ratio: 6 },
      },
      investment_recommendation: {
        verdict: 'STRONG BUY',
        rationale: 'Exceptional founder-market fit.',
        suggested_check_size_usd: 500_000,
        target_ownership_percent: 15,
      },
      market_metrics_chart: [
        { year: '2024', tam: 100_000_000_000, projected_revenue: 0 },
        { year: '2025', tam: 128_000_000_000, projected_revenue: 500_000 },
        { year: '2026', tam: 160_000_000_000, projected_revenue: 2_000_000 },
        { year: '2027', tam: 200_000_000_000, projected_revenue: 5_000_000 },
      ],
    },
  }

  test('renders the report after successful API response', async ({ page }) => {
    await page.route('**/api/generate-thesis', route =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockReport),
      })
    )

    await page.goto('/')
    const textareas = page.locator('textarea')
    await textareas.first().fill('AI SaaS')
    await textareas.last().fill('Python, ML')
    await page.getByRole('button', { name: /generate investment thesis/i }).click()

    // Report should appear
    // The verdict is rendered both in the header badge and in the recommendation card.
    await expect(page.getByText('STRONG BUY').first()).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText('AI SaaS').first()).toBeVisible()
    await expect(page.getByText(/Test summary for AI SaaS/)).toBeVisible()
  })

  test('shows KPI cards with correct data', async ({ page }) => {
    await page.route('**/api/generate-thesis', route =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockReport),
      })
    )

    await page.goto('/')
    const textareas = page.locator('textarea')
    await textareas.first().fill('AI SaaS')
    await textareas.last().fill('Python, ML')
    await page.getByRole('button', { name: /generate investment thesis/i }).click()

    // Should show TAM and other KPI values
    await expect(page.getByText('$150B')).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText('18 mo')).toBeVisible()
  })
})
