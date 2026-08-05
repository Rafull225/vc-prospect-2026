import '@testing-library/jest-dom'

// Polyfill ResizeObserver for recharts ResponsiveContainer in jsdom
(globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
