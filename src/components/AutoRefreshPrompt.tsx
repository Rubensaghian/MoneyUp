import { useEffect, useRef, useState } from 'react';
import Button from '@mui/material/Button';
import Snackbar from '@mui/material/Snackbar';
import { getJson } from '../api/client';

const POLL_MS = 45_000;

/** Polls the cheap DB-backed /api/data-version (never Plaid) while the tab is visible and offers a refetch on change. */
export default function AutoRefreshPrompt({ onRefresh }: { onRefresh: () => void }) {
    const [available, setAvailable] = useState(false);
    const known = useRef<string | null>(null);
    const latest = useRef<string | null>(null);

    useEffect(() => {
        let controller: AbortController | undefined;
        async function check() {
            if (document.visibilityState !== 'visible') return;
            controller?.abort();
            controller = new AbortController();
            try {
                const { version } = await getJson<{ version: string }>('/api/data-version', controller.signal);
                latest.current = version;
                if (known.current === null) known.current = version;
                else if (version !== known.current) setAvailable(true);
            } catch {
                // Offline or signed out: the next poll tries again.
            }
        }
        void check();
        const timer = window.setInterval(() => void check(), POLL_MS);
        document.addEventListener('visibilitychange', check);
        return () => {
            controller?.abort();
            window.clearInterval(timer);
            document.removeEventListener('visibilitychange', check);
        };
    }, []);

    function refresh() {
        known.current = latest.current;
        setAvailable(false);
        onRefresh();
    }

    return (
        <Snackbar open={available} message="New data available"
            action={<Button color="inherit" size="small" onClick={refresh}>Refresh</Button>} />
    );
}
