import { useState } from 'react';
import type { PointerEvent } from 'react';
import { Text } from '@astryxdesign/core/Text';

export type TrendPoint = { at: number; value: number };

const PAD = 8; // percent kept clear above and below the line so it never touches the edges

// A small line chart with the high and low on the left, the first and last date underneath, and a readout of the
// hovered day (the latest day when nothing is hovered). Spaced by time, so a gap in the data shows as a gap.
// Hover only: the number next to it carries the same information for keyboard and screen reader users.
export default function TrendChart({ points, label, color, formatValue, formatAt }: {
    points: TrendPoint[]; label: string; color: string; formatValue: (value: number) => string; formatAt: (at: number) => string;
}) {
    const [hover, setHover] = useState<number | null>(null);
    if (points.length < 2) return null;

    const values = points.map(p => p.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min; // 0 for a flat line, which is drawn in the middle instead of dividing by zero
    const first = points[0].at;
    const last = points[points.length - 1].at;
    const span = last - first || 1;
    const x = (p: TrendPoint) => ((p.at - first) / span) * 100;
    const y = (p: TrendPoint) => PAD + (1 - (range === 0 ? 0.5 : (p.value - min) / range)) * (100 - 2 * PAD);
    const line = points.map(p => `${x(p)},${y(p)}`).join(' ');
    const shown = hover === null ? points[points.length - 1] : points[hover];

    function track(event: PointerEvent<HTMLDivElement>) {
        const box = event.currentTarget.getBoundingClientRect();
        const at = first + ((event.clientX - box.left) / box.width) * span;
        let nearest = 0;
        points.forEach((p, i) => { if (Math.abs(p.at - at) < Math.abs(points[nearest].at - at)) nearest = i; });
        setHover(nearest);
    }

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', minHeight: 20 }}>
                <Text type="supporting" color="secondary" hasTabularNumbers>{formatAt(shown.at)} · {formatValue(shown.value)}</Text>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 12, rowGap: 4 }}>
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <Text type="supporting" color="secondary" hasTabularNumbers>{formatValue(max)}</Text>
                    <Text type="supporting" color="secondary" hasTabularNumbers>{formatValue(min)}</Text>
                </div>
                <div role="img" aria-label={label} onPointerMove={track} onPointerLeave={() => setHover(null)}
                    style={{ position: 'relative', height: 140, touchAction: 'pan-y', borderBottom: '1px solid rgba(128, 128, 128, 0.3)' }}>
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
                        <polygon points={`${line} 100,100 0,100`} fill={color} opacity={0.12} />
                        <polyline points={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round"
                            vectorEffect="non-scaling-stroke" />
                        {hover !== null && <line x1={x(shown)} x2={x(shown)} y1={0} y2={100} stroke="currentColor" opacity={0.25}
                            strokeWidth={1} vectorEffect="non-scaling-stroke" />}
                    </svg>
                    {hover !== null && <div style={{ position: 'absolute', left: `${x(shown)}%`, top: `${y(shown)}%`, width: 10, height: 10,
                        marginLeft: -5, marginTop: -5, borderRadius: '50%', background: color, pointerEvents: 'none' }} />}
                </div>
                <div />
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Text type="supporting" color="secondary">{formatAt(first)}</Text>
                    <Text type="supporting" color="secondary">{formatAt(last)}</Text>
                </div>
            </div>
        </div>
    );
}
