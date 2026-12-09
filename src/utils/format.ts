export function formatMoney(value: number, currency: string | null): string {
  if (currency) {
    try {
      return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(value);
    } catch {
      // Unofficial currencies may not be supported by Intl.
    }
  }
  const amount = value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return currency ? `${amount} ${currency}` : amount;
}

// Colour convention: money in and positive net are green, a negative net is red, ordinary spending stays neutral.
// Text has no green/red colour, so this applies the theme's text tokens through `style`.
export type Tone = 'success' | 'error' | 'neutral';
export const toneStyle = (tone?: Tone) => tone === 'success' || tone === 'error' ? { color: `var(--color-text-${tone})` } : undefined;
export const netTone = (value: number): Tone => value > 0 ? 'success' : value < 0 ? 'error' : 'neutral';

export function formatDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  });
}
