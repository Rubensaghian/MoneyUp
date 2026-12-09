import type { Budget } from '../api/budgets';

const DAY = 86_400_000;

// shortcut: pace assumes spending is even across the period and ignores timezones, add per-budget timezone if it misleads near period edges.
export function pace(b: Budget): { label: string; variant: 'success' | 'warning' | 'error'; daysLeft: number } {
    const start = Date.parse(`${b.periodStart}T00:00:00Z`);
    const end = Date.parse(`${b.periodEnd}T00:00:00Z`) + DAY;
    const daysLeft = Math.max(0, Math.ceil((end - Date.now()) / DAY));
    if (b.spent > b.amount) return { label: 'Over budget', variant: 'error', daysLeft };
    const elapsed = Math.min(Math.max((Date.now() - start) / (end - start), 0), 1);
    return b.spent / b.amount > elapsed + 0.1
        ? { label: 'Ahead of pace', variant: 'warning', daysLeft }
        : { label: 'On track', variant: 'success', daysLeft };
}
