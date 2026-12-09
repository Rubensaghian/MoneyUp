import { Avatar } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Divider } from '@astryxdesign/core/Divider';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { BankAccount, BankConnection } from '../api/accounts';
import { formatMoney } from '../utils/format';

type Props = {
  connection: BankConnection;
  number: number;
  onReconnect: (connectionId: string) => void;
  reconnectDisabled: boolean;
  onRemoveConnection: (connection: BankConnection) => void;
  onEditAccount: (account: BankAccount) => void;
  onRemoveAccount: (account: BankAccount) => void;
};

export default function BankConnectionCard({ connection, number, onReconnect, reconnectDisabled,
  onRemoveConnection, onEditAccount, onRemoveAccount }: Props) {
  const manual = connection.manual === true;
  const { errorCode, transactionsSyncedAt } = connection;
  // Only warn about what the user can fix by logging in again; other failures are logged on the server.
  const problem = errorCode === 'ITEM_LOGIN_REQUIRED' ? 'Log in to this bank again to keep it updating.'
    : errorCode?.startsWith('PENDING_') ? 'This bank connection will stop working soon. Reconnect to keep it updating.'
    : null;
  const institutionName = connection.institutionName?.trim();
  const heading = institutionName || `Bank connection ${number}`;
  const headingId = `connection-${connection.id}-heading`;
  const count = connection.accounts.length;

  return (
    <Card padding={0}>
      <section aria-labelledby={headingId}>
        <VStack gap={0}>
          <VStack gap={2} padding={4}>
            <HStack gap={2} align="center" justify="between" wrap="wrap">
              <HStack gap={2} align="center">
                <Avatar name={heading} src={connection.institutionLogo ?? undefined} shape="rounded" size="lg" tooltip={false} />
                <VStack gap={0.5}>
                  <Heading level={2} id={headingId}>{heading}</Heading>
                  {!manual && <Text type="supporting" color="secondary">
                    {connection.accountsLastFetchedAt
                      ? `Details retrieved ${new Date(connection.accountsLastFetchedAt).toLocaleString()}`
                      : 'Account details have not been retrieved yet'}
                    {transactionsSyncedAt && ` · Transactions synced ${new Date(transactionsSyncedAt).toLocaleString()}`}
                  </Text>}
                </VStack>
              </HStack>
              <HStack gap={1} align="center">
                <Badge label={`${count} ${count === 1 ? 'account' : 'accounts'}`} />
                {!manual && <Button label="Remove" size="sm" variant="destructive" isDisabled={reconnectDisabled}
                  tooltip={`Remove ${heading}`} onClick={() => onRemoveConnection(connection)} />}
              </HStack>
            </HStack>
            {problem && (
              <Banner status="warning" title={problem}
                endContent={<Button label="Reconnect" size="sm" isDisabled={reconnectDisabled}
                  onClick={() => onReconnect(connection.id)} />} />
            )}
            {!institutionName && (
              <Text type="supporting" color="secondary">Bank name unavailable. Details will appear here once your bank syncs.</Text>
            )}
          </VStack>
          <Divider />
          <VStack padding={4}>
            {count === 0 ? (
              <Text color="secondary">
                {connection.accountsLastFetchedAt
                  ? 'No active accounts were returned for this connection.'
                  : 'Your bank is linked. Account details will appear here once your bank syncs.'}
              </Text>
            ) : (
              <Grid columns={{ minWidth: 260, repeat: 'fit' }} gap={3}>
                {connection.accounts.map(account => (
                  <Card key={account.id} variant="muted" padding={3}
                    style={{ border: '1px solid color-mix(in srgb, currentColor 12%, transparent)' }}>
                    <VStack gap={2}>
                      <VStack gap={0.5}>
                        <Text weight="semibold">{account.name}</Text>
                        <Text type="supporting" color="secondary">
                          {[account.mask && `•••• ${account.mask}`, (account.subtype || account.type)?.replaceAll('_', ' ')]
                            .filter(Boolean).join(' · ')}
                        </Text>
                        {account.officialName && account.officialName !== account.name && (
                          <Text type="supporting" color="secondary">{account.officialName}</Text>
                        )}
                      </VStack>
                      <VStack gap={0.5}>
                        <Text type="supporting" color="secondary">Current balance</Text>
                        <Heading level={3} type="display-3" style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {account.currentBalance === null ? 'Unavailable' : formatMoney(account.currentBalance, account.currencyCode)}
                        </Heading>
                        {account.availableBalance !== null && (
                          <Text type="supporting" color="secondary" hasTabularNumbers>
                            {account.type === 'credit' ? 'Available credit' : 'Available'}: {formatMoney(account.availableBalance, account.currencyCode)}
                          </Text>
                        )}
                      </VStack>
                      {manual && (
                        <HStack gap={1}>
                          <Button label="Edit" size="sm" tooltip={`Edit ${account.name}`} onClick={() => onEditAccount(account)} />
                          <Button label="Remove" size="sm" variant="destructive" tooltip={`Remove ${account.name}`}
                            onClick={() => onRemoveAccount(account)} />
                        </HStack>
                      )}
                    </VStack>
                  </Card>
                ))}
              </Grid>
            )}
          </VStack>
        </VStack>
      </section>
    </Card>
  );
}
