// A tiny line chart, spaced by time so a gap in the data shows as a gap. The text next to it carries the numbers,
// so this only needs a label for screen readers.
export default function Sparkline({ points, label, color }: { points: { at: number; value: number }[]; label: string; color: string }) {
    if (points.length < 2) return null;
    const values = points.map(p => p.value);
    const min = Math.min(...values);
    const range = Math.max(...values) - min || 1; // a flat line sits at the bottom instead of dividing by zero
    const first = points[0].at;
    const span = points[points.length - 1].at - first || 1;
    const line = points.map(p => `${((p.at - first) / span) * 200},${44 - ((p.value - min) / range) * 40}`).join(' ');
    return (
        <svg role="img" aria-label={label} viewBox="0 0 200 48" preserveAspectRatio="none" style={{ width: '100%', height: 48 }}>
            <polyline points={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round"
                vectorEffect="non-scaling-stroke" />
        </svg>
    );
}
