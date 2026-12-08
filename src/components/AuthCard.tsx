import type { ReactNode } from 'react';
import { Card } from '@astryxdesign/core/Card';

/** The centered card the logged-out screens (login, sign up, reset password) share. */
export default function AuthCard({ children }: { children: ReactNode }) {
  return (
    <main style={{ display: 'grid', placeItems: 'start center', padding: '64px 16px' }}>
      <Card padding={5} width="100%" maxWidth={440}>{children}</Card>
    </main>
  );
}
