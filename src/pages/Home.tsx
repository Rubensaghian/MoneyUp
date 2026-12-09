import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Spinner } from '@astryxdesign/core/Spinner';
import { useAuth } from '../auth/AuthContext';
import LandingPage from './LandingPage';
import MainPage from './MainPage';

/** "/" is the dashboard when signed in and the public landing page otherwise. */
export default function Home() {
  const { user, isLoading, error, refreshSession } = useAuth();
  // Same as RequireAuth: a failed session check is not "signed out", so offer a retry rather than the sign-up page.
  if (error) return <Banner status="error" title={error} endContent={<Button label="Retry" size="sm" onClick={() => void refreshSession()} />} />;
  if (isLoading) return <div role="status" style={{ display: 'grid', placeItems: 'center', padding: 64 }}><Spinner size="lg" label="Loading…" /></div>;
  return user ? <MainPage /> : <LandingPage />;
}
