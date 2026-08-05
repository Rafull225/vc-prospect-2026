export const formatUSD = (n: number): string =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)

export const formatMillions = (n: number): string =>
  n >= 1_000_000_000
    ? `$${(n / 1_000_000_000).toFixed(1)}B`
    : `$${(n / 1_000_000).toFixed(1)}M`

export const formatDate = (iso: string, options?: Intl.DateTimeFormatOptions): string =>
  new Date(iso).toLocaleDateString('en-US', options)
