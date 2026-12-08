import { useEffect, useRef, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { useToast } from '@astryxdesign/core/Toast';
import { getJson } from '../api/client';

const POLL_MS = 45_000;
// Polling must not keep the server session alive forever: after this long without input it stops, so the server's idle timeout applies.
const IDLE_MS = 10 * 60_000;
const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const;

const fetchVersion = (signal?: AbortSignal) => getJson<{ version: string }>('/api/data-version', signal).then(r => r.version);

/** Polls the cheap DB-backed /api/data-version (never Plaid) while the tab is visible and the user is active, and offers a refetch on change. */
export default function AutoRefreshPrompt({ onRefresh }: { onRefresh: () => void }) {
    const toast = useToast();
    const [available, setAvailable] = useState(false);
    const known = useRef<string | null>(null);
    const lastActivity = useRef(Date.now());

    useEffect(() => {
        let controller: AbortController | undefined;
        const idle = () => Date.now() - lastActivity.current > IDLE_MS;
        async function check() {
            // The very first check also runs in a hidden tab, so the baseline is taken as early as possible.
            if (known.current !== null && (document.visibilityState !== 'visible' || idle())) return;
            controller?.abort();
            controller = new AbortController();
            try {
                const version = await fetchVersion(controller.signal);
                if (known.current === null) known.current = version;
                else if (version !== known.current) setAvailable(true);
            } catch {
                // Offline or signed out: the next poll tries again.
            }
        }
        // Input, or coming back to the tab, resumes polling and checks at once if it had stopped.
        function onActivity() {
            const wasIdle = idle();
            lastActivity.current = Date.now();
            if (wasIdle) void check();
        }
        function onVisible() {
            if (document.visibilityState !== 'visible') return;
            lastActivity.current = Date.now();
            void check();
        }
        void check();
        const timer = window.setInterval(() => void check(), POLL_MS);
        document.addEventListener('visibilitychange', onVisible);
        ACTIVITY_EVENTS.forEach(name => document.addEventListener(name, onActivity, { capture: true, passive: true }));
        return () => {
            controller?.abort();
            window.clearInterval(timer);
            document.removeEventListener('visibilitychange', onVisible);
            ACTIVITY_EVENTS.forEach(name => document.removeEventListener(name, onActivity, { capture: true }));
        };
    }, []);

    async function refresh() {
        setAvailable(false);
        // New baseline BEFORE refetching: a change that lands during the refetch still prompts again.
        try {
            known.current = await fetchVersion();
        } catch {
            // Keep the old baseline: the next poll prompts again.
        }
        onRefresh();
    }

    useEffect(() => {
        if (!available) return;
        return toast({
            body: 'New data available', isAutoHide: false,
            endContent: <Button label="Refresh" size="sm" variant="ghost" onClick={() => void refresh()} />,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps -- show once per change; refresh only reads refs and onRefresh
    }, [available]);

    return null;
}
