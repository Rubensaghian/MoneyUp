import { useState } from 'react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { DropdownMenu } from '@astryxdesign/core/DropdownMenu';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { Text } from '@astryxdesign/core/Text';
import { TopNav, TopNavItem } from '@astryxdesign/core/TopNav';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const pages = [
  { to: '/', label: 'Home' },
  { to: '/accounts', label: 'Accounts' },
  { to: '/transactions', label: 'Transactions' },
  { to: '/budget', label: 'Budgets' },
  { to: '/cashflow', label: 'Cash flow' },
];

export default function Navigation() {
  const { user, isLoading, signOut } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleLogout = async () => {
    if (isSigningOut) return;
    setError('');
    setIsSigningOut(true);
    try {
      await signOut();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not log out. Please try again.');
    } finally {
      setIsSigningOut(false);
    }
  };

  const account = [
    { label: 'Profile', onClick: () => navigate('/profile') },
    { label: 'Settings', onClick: () => navigate('/settings') },
    { label: isSigningOut ? 'Logging out…' : 'Log out', isDisabled: isSigningOut, onClick: () => void handleLogout() },
  ];

  return (
    <>
      <TopNav label="Main navigation"
        heading={<RouterLink to="/" aria-label="Plata Up home" style={{ textDecoration: 'none', color: 'inherit' }}>
          <HStack gap={1.5} align="center">
            <Avatar name="P" shape="rounded" size="sm" tooltip={false} />
            <Text weight="bold" size="lg">Plata Up</Text>
          </HStack>
        </RouterLink>}
        startContent={user && <div className="nav-desktop">
          <HStack gap={0.5}>
            {pages.map(page => <TopNavItem key={page.to} label={page.label} href={page.to}
              isSelected={page.to === '/' ? pathname === '/' : pathname.startsWith(page.to)} />)}
          </HStack>
        </div>}
        endContent={<>
          {isLoading && <Skeleton width={120} height={32} />}
          {user && <HStack gap={1} align="center">
            {/* Wide screens: pages sit in the bar, so the menu only holds the account. */}
            <div className="nav-desktop">
              <DropdownMenu placement="below" alignment="end" items={account}
                button={{ label: user.username, variant: 'ghost', icon: <Avatar name={user.username} size="xsm" tooltip={false} /> }} />
            </div>
            <div className="nav-mobile">
              <DropdownMenu placement="below" alignment="end" hasChevron={false} menuWidth={220}
                button={{ label: 'Open navigation menu', isIconOnly: true, variant: 'ghost', icon: <Icon icon="menu" /> }}
                items={[
                  ...pages.map(page => ({ label: page.label, onClick: () => navigate(page.to) })),
                  { type: 'divider' as const },
                  ...account,
                ]} />
            </div>
          </HStack>}
          {!isLoading && !user && <HStack gap={1}>
            <Button label="Log in" variant="ghost" size="sm" href="/login" />
            <Button label="Sign up" variant="primary" size="sm" href="/signup" />
          </HStack>}
        </>} />
      {error && <Banner status="error" container="section" title={error} isDismissable onDismiss={() => setError('')} />}
    </>
  );
}
