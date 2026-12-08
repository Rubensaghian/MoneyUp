import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

export default function RequireAuth() {
  const { user, isLoading, error, refreshSession } = useAuth();
  const location = useLocation();

  if (isLoading) return <div role="status" style={{ display: 'grid', placeItems: 'center', padding: 64 }}><Spinner size="lg" label="Checking your session…" /></div>;

  if (error) {
    return (
      <Banner status="error" title={error}
        endContent={<Button label="Retry" size="sm" onClick={() => void refreshSession()} />} />
    );
  }

  if (!user) {
    const from = location.pathname + location.search + location.hash;
    return <Navigate to="/login" replace state={{ from }} />;
  }

  return <Outlet />;
}
